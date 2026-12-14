import { addMinutes, format } from "date-fns";
import { MakerspaceDefaultHours } from "../../../types/MakerspaceHours";

export interface ShiftTag {
  id: number;
  makerspaceID: number;
  name: string;
}

export interface ShiftPerson {
  id: number;
  firstName: string;
  lastName: string;
}

export interface ShiftAssignment {
  id: number;
  shiftID: number;
  userID: number;
  start: string;
  end: string;
  status: "pending" | "accepted";
  user: ShiftPerson | null;
}

export interface Shift {
  id: number;
  makerspaceID: number;
  seriesID: number | null;
  title: string;
  notes: string;
  start: string;
  end: string;
  requiredTag: ShiftTag | null;
  assignments: ShiftAssignment[];
  openSegments: { start: string, end: string }[];
}

export interface ShiftWarning {
  type: string;
  message: string;
  hours: number;
  limit: number;
  windowStart: string;
  windowEnd: string;
}

export interface ShiftSettings {
  maxConsecutiveHours: number;
  maxWeeklyHours: number;
  slotMinutes: number;
  timeZone: string;
}

export interface SpecialHours {
  day: string;
  open: string | null;
  close: string | null;
  closed: boolean;
}

export function personName(person: ShiftPerson | null | undefined) {
  return person ? `${person.firstName} ${person.lastName}` : "Unknown";
}

export function formatRange(start: Date, end: Date) {
  const sameDay = format(start, "yyyyMMdd") === format(end, "yyyyMMdd");
  return sameDay
    ? `${format(start, "EEE MMM d, h:mm a")} – ${format(end, "h:mm a")}`
    : `${format(start, "EEE MMM d, h:mm a")} – ${format(end, "EEE MMM d, h:mm a")}`;
}

/** Every slot boundary from start to end inclusive */
export function slotOptions(start: Date, end: Date, slotMinutes: number): Date[] {
  const options: Date[] = [];
  for (let t = start; t.getTime() <= end.getTime(); t = addMinutes(t, slotMinutes)) {
    options.push(t);
  }
  return options;
}

const hoursDayFormatter = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });

/** Open hours window (minutes after midnight) for a calendar day, or undefined if closed/unknown */
export function openWindowForDay(
  day: Date,
  defaults: MakerspaceDefaultHours[],
  special: SpecialHours[]
): { open: number, close: number } | undefined {
  const dayKey = format(day, "yyyy-MM-dd");
  const override = special.find((s) => hoursDayFormatter.format(new Date(s.day)) === dayKey);
  const hours = override ?? defaults.find((d) => d.dayOfWeek === day.getDay());
  if (!hours || hours.closed || !hours.open || !hours.close) {
    return undefined;
  }
  const toMinutes = (t: string) => Number(t.substring(0, 2)) * 60 + Number(t.substring(3, 5));
  return { open: toMinutes(hours.open), close: toMinutes(hours.close) };
}
