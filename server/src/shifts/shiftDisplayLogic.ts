/**
 * Pure logic (no database access) for the on-shift display pages.
 */
import { TimeRange, computeOpenSegments } from "./shiftLogic.js";

export interface DisplayAssignment {
  userID: number;
  start: Date;
  end: Date;
  status: string;
}

export interface DisplayShift extends TimeRange {
  assignments: TimeRange[];
}

/** Whether the assignment covers the given moment (start inclusive, end exclusive) */
export function isActiveAt(a: TimeRange, now: Date): boolean {
  return a.start.getTime() <= now.getTime() && now.getTime() < a.end.getTime();
}

/**
 * Assignments covering "now". Pending assignments (scheduled by a manager, not yet acknowledged by the
 * staff member) count: they are still scheduled to be on the floor, and are the common case.
 */
export function selectCurrent<T extends DisplayAssignment>(assignments: T[], now: Date): T[] {
  return assignments
    .filter((a) => isActiveAt(a, now))
    .sort((a, b) => a.start.getTime() - b.start.getTime() || a.userID - b.userID);
}

/**
 * Assignments starting after now but within windowMs. A person who is already on shift and whose next
 * assignment starts right as the current one ends is continuing, not "coming on", so they are left out.
 */
export function selectUpcoming<T extends DisplayAssignment>(assignments: T[], now: Date, windowMs: number): T[] {
  const current = assignments.filter((a) => isActiveAt(a, now));
  const limit = now.getTime() + windowMs;

  return assignments
    .filter((a) => a.start.getTime() > now.getTime() && a.start.getTime() <= limit)
    .filter((a) => !current.some((c) => c.userID === a.userID && c.end.getTime() >= a.start.getTime()))
    .sort((a, b) => a.start.getTime() - b.start.getTime() || a.userID - b.userID);
}

/** Unfilled parts of the shift that are still ahead of now (clipped to now) and start before the horizon */
export function openSegmentsAhead(shift: DisplayShift, now: Date, horizon: Date): TimeRange[] {
  if (shift.end.getTime() <= now.getTime() || shift.start.getTime() >= horizon.getTime()) {
    return [];
  }
  return computeOpenSegments(shift, shift.assignments)
    .map((s) => ({ start: new Date(Math.max(s.start.getTime(), now.getTime())), end: s.end }))
    .filter((s) => s.end.getTime() > s.start.getTime() && s.start.getTime() < horizon.getTime());
}
