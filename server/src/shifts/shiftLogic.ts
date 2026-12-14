/**
 * Pure scheduling logic (no database access): time zone helpers, repeat expansion,
 * open-segment calculation, and workload warnings.
 */

export const SLOT_MINUTES = 30;
export const SLOT_MS = SLOT_MINUTES * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MAX_OCCURRENCES = 400;

export interface ShiftLimits {
  maxConsecutiveHours: number;
  maxWeeklyHours: number;
  timeZone: string;
}

function positiveNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function getShiftLimits(): ShiftLimits {
  return {
    maxConsecutiveHours: positiveNumber(process.env.SHIFT_MAX_CONSECUTIVE_HOURS, 6),
    maxWeeklyHours: positiveNumber(process.env.SHIFT_MAX_WEEKLY_HOURS, 20),
    timeZone: process.env.SHIFT_TIMEZONE || "America/New_York"
  };
}

export interface TimeRange {
  start: Date;
  end: Date;
}

// ---------- Time zone helpers ----------

interface LocalParts {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number;
  minute: number;
  weekday: number; // 0 = Sunday
}

function localParts(date: Date, timeZone: string): LocalParts {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric"
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const year = get("year");
  const month = get("month");
  const day = get("day");
  return {
    year,
    month,
    day,
    hour: get("hour"),
    minute: get("minute"),
    weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  };
}

function zoneOffsetMs(date: Date, timeZone: string): number {
  const p = localParts(date, timeZone);
  const wholeSeconds = Math.floor(date.getTime() / 1000);
  const asUTC = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, wholeSeconds % 60);
  return asUTC - wholeSeconds * 1000;
}

/** Converts a wall-clock time in the zone to an instant. Day/month overflow is normalized (e.g. day 35). */
function zonedTimeToUtc(year: number, month: number, day: number, hour: number, minute: number, timeZone: string): Date {
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  const offset = zoneOffsetMs(new Date(guess), timeZone);
  let result = guess - offset;
  const adjusted = zoneOffsetMs(new Date(result), timeZone);
  if (adjusted !== offset) {
    result = guess - adjusted;
  }
  return new Date(result);
}

/** Start (Sunday 00:00 local) of the week containing the instant */
export function startOfWeek(date: Date, timeZone: string): Date {
  const p = localParts(date, timeZone);
  return zonedTimeToUtc(p.year, p.month, p.day - p.weekday, 0, 0, timeZone);
}

export function nextWeekStart(weekStart: Date, timeZone: string): Date {
  const p = localParts(weekStart, timeZone);
  return zonedTimeToUtc(p.year, p.month, p.day + 7, 0, 0, timeZone);
}

// ---------- Repeats ----------

/**
 * Expands a shift into every occurrence up to and including repeatUntil.
 * Occurrences keep the same local wall-clock time across daylight saving changes.
 */
export function expandOccurrences(
  start: Date,
  end: Date,
  repeat: "WEEKLY",
  repeatUntil: Date,
  timeZone: string
): TimeRange[] {
  const p = localParts(start, timeZone);
  const duration = end.getTime() - start.getTime();
  const step = 7;
  const result: TimeRange[] = [];

  for (let i = 0; i < MAX_OCCURRENCES; i++) {
    const s = zonedTimeToUtc(p.year, p.month, p.day + i * step, p.hour, p.minute, timeZone);
    if (s.getTime() > repeatUntil.getTime()) {
      break;
    }
    result.push({ start: s, end: new Date(s.getTime() + duration) });
  }

  return result;
}

// ---------- Open (claimable) time ----------

/** The parts of a shift not covered by any assignment */
export function computeOpenSegments(shift: TimeRange, assignments: TimeRange[]): TimeRange[] {
  const sorted = [...assignments].sort((a, b) => a.start.getTime() - b.start.getTime());
  const open: TimeRange[] = [];
  let cursor = shift.start.getTime();
  const shiftEnd = shift.end.getTime();

  for (const a of sorted) {
    const aStart = Math.max(a.start.getTime(), shift.start.getTime());
    const aEnd = Math.min(a.end.getTime(), shiftEnd);
    if (aEnd <= aStart) {
      continue;
    }
    if (aStart > cursor) {
      open.push({ start: new Date(cursor), end: new Date(aStart) });
    }
    cursor = Math.max(cursor, aEnd);
  }

  if (cursor < shiftEnd) {
    open.push({ start: new Date(cursor), end: new Date(shiftEnd) });
  }

  return open;
}

export function overlaps(a: TimeRange, b: TimeRange): boolean {
  return a.start.getTime() < b.end.getTime() && b.start.getTime() < a.end.getTime();
}

/** Validates a requested sub-range of a shift is on 30 minute boundaries and within the shift */
export function validateSlotRange(shift: TimeRange, range: TimeRange): string | undefined {
  const s = range.start.getTime();
  const e = range.end.getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) {
    return "End must be after start";
  }
  if (s < shift.start.getTime() || e > shift.end.getTime()) {
    return "Requested time must be within the shift";
  }
  const fromStart = s - shift.start.getTime();
  const toEnd = shift.end.getTime() - e;
  if (fromStart % SLOT_MS !== 0 || toEnd % SLOT_MS !== 0) {
    return `Times must be in ${SLOT_MINUTES} minute increments`;
  }
  return undefined;
}

// ---------- Warnings ----------

export type ShiftWarningType = "CONSECUTIVE_HOURS" | "WEEKLY_HOURS";

export interface ShiftWarning {
  type: ShiftWarningType;
  message: string;
  hours: number;
  limit: number;
  windowStart: Date;
  windowEnd: Date;
}

function formatHours(hours: number): string {
  return Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
}

/**
 * Checks one person's assignments (in a single makerspace) against the limits.
 * Back to back assignments are treated as one continuous block.
 */
export function computeWarnings(assignments: TimeRange[], limits: ShiftLimits): ShiftWarning[] {
  const warnings: ShiftWarning[] = [];
  const sorted = [...assignments].sort((a, b) => a.start.getTime() - b.start.getTime());

  const blocks: TimeRange[] = [];
  for (const a of sorted) {
    const last = blocks[blocks.length - 1];
    if (last && a.start.getTime() <= last.end.getTime()) {
      if (a.end.getTime() > last.end.getTime()) {
        last.end = a.end;
      }
    } else {
      blocks.push({ start: a.start, end: a.end });
    }
  }

  for (const block of blocks) {
    const hours = (block.end.getTime() - block.start.getTime()) / HOUR_MS;
    if (hours > limits.maxConsecutiveHours) {
      warnings.push({
        type: "CONSECUTIVE_HOURS",
        message: `${formatHours(hours)} consecutive hours scheduled (limit ${formatHours(limits.maxConsecutiveHours)})`,
        hours,
        limit: limits.maxConsecutiveHours,
        windowStart: block.start,
        windowEnd: block.end
      });
    }
  }

  const weekHours = new Map<number, { start: Date, end: Date, ms: number }>();
  for (const block of blocks) {
    let weekStart = startOfWeek(block.start, limits.timeZone);
    while (weekStart.getTime() < block.end.getTime()) {
      const weekEnd = nextWeekStart(weekStart, limits.timeZone);
      const ms = Math.min(block.end.getTime(), weekEnd.getTime()) - Math.max(block.start.getTime(), weekStart.getTime());
      if (ms > 0) {
        const entry = weekHours.get(weekStart.getTime()) ?? { start: weekStart, end: weekEnd, ms: 0 };
        entry.ms += ms;
        weekHours.set(weekStart.getTime(), entry);
      }
      weekStart = weekEnd;
    }
  }

  for (const week of weekHours.values()) {
    const hours = week.ms / HOUR_MS;
    if (hours > limits.maxWeeklyHours) {
      warnings.push({
        type: "WEEKLY_HOURS",
        message: `${formatHours(hours)} hours scheduled this week (limit ${formatHours(limits.maxWeeklyHours)})`,
        hours,
        limit: limits.maxWeeklyHours,
        windowStart: week.start,
        windowEnd: week.end
      });
    }
  }

  return warnings;
}
