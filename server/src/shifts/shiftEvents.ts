import { EventEmitter } from "events";
import { ShiftAssignmentRow, ShiftRow } from "../database/knex/tables.js";

/**
 * Every change to the schedule is announced here. Nothing listens yet; this is the
 * hook where Slack/email notifications can subscribe later without touching the resolvers.
 */
export type ShiftEvent =
  | { type: "shift.created"; shift: ShiftRow; actorID: number }
  | { type: "shift.updated"; shift: ShiftRow; actorID: number }
  | { type: "shift.deleted"; shift: ShiftRow; actorID: number }
  | { type: "shift.assigned"; shift: ShiftRow; assignment: ShiftAssignmentRow; actorID: number }
  | { type: "shift.accepted"; shift: ShiftRow; assignment: ShiftAssignmentRow; actorID: number }
  /** A staff member rejected or was removed from time; the time is now claimable again */
  | { type: "shift.released"; shift: ShiftRow; assignment: ShiftAssignmentRow; actorID: number }
  | { type: "shift.claimed"; shift: ShiftRow; assignment: ShiftAssignmentRow; actorID: number };

const emitter = new EventEmitter();

export function emitShiftEvent(event: ShiftEvent) {
  try {
    emitter.emit("shift", event);
  } catch (e) {
    console.error("Shift event listener failed", e);
  }
}

export function onShiftEvent(listener: (event: ShiftEvent) => void) {
  emitter.on("shift", listener);
}
