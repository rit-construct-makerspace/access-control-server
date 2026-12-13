/**
 * checklistSchedule.ts
 * Pure scheduling helpers for opening / closing checklists. Kept free of DB access so they are easy to test.
 */

export const CHECKLIST_TIMEZONE = "America/New_York";
export const CHECKLIST_LEAD_MINUTES = 60;

export type ChecklistTrigger = "ON_OPENING" | "ON_CLOSING";

const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: CHECKLIST_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export interface LocalTime {
  /** YYYY-MM-DD in the makerspace timezone */
  date: string;
  /** Minutes since local midnight */
  minutes: number;
}

export function getLocalTime(now: Date): LocalTime {
  const parts: Record<string, string> = {};
  for (const p of partsFormatter.formatToParts(now)) {
    parts[p.type] = p.value;
  }
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

/** "HH:MM" or "HH:MM:SS" -> minutes since midnight, or null if unparseable */
export function timeToMinutes(time: string | null | undefined): number | null {
  const match = /^(\d{1,2}):(\d{2})/.exec(time ?? "");
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function dateToDayNumber(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

/** Whether a template starting on startDate and repeating every `everyDays` days is scheduled on `date` */
export function isScheduledOn(startDate: string, everyDays: number, date: string): boolean {
  const interval = Math.max(1, Math.floor(everyDays));
  const diff = dateToDayNumber(date) - dateToDayNumber(startDate);
  return diff >= 0 && diff % interval === 0;
}

/** Minute-of-day of the opening / closing time, or null when closed or without hours that day */
export function checklistDueMinutes(
  trigger: ChecklistTrigger,
  hours: { open: string | null; close: string | null; closed: boolean }
): number | null {
  if (hours.closed) return null;
  return timeToMinutes(trigger === "ON_OPENING" ? hours.open : hours.close);
}

/** The minute-of-day at which a checklist appears: an hour before it is due */
export function checklistAvailableMinutes(dueMinutes: number): number {
  return Math.max(0, dueMinutes - CHECKLIST_LEAD_MINUTES);
}

/** Converts a local date + minutes-of-day in the makerspace timezone to a UTC Date */
export function localToDate(date: string, minutes: number): Date {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, Math.floor(minutes / 60), minutes % 60);
  // Find the zone offset at that instant and correct for it
  const local = getLocalTime(new Date(guess));
  const localAsUtc = Date.UTC(
    Number(local.date.slice(0, 4)),
    Number(local.date.slice(5, 7)) - 1,
    Number(local.date.slice(8, 10)),
    Math.floor(local.minutes / 60),
    local.minutes % 60
  );
  return new Date(guess - (localAsUtc - guess));
}
