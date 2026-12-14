import { knex } from "../../knex/index.js";
import { ShiftAssignmentRow, ShiftRow } from "../../knex/tables.js";
import { TimeRange } from "../../../shifts/shiftLogic.js";

export type AssignmentWithMakerspace = ShiftAssignmentRow & { makerspaceID: number, shiftTitle: string };

/** Assignments touching the range in the given makerspaces, for non-archived users */
export async function getAssignmentsInRange(makerspaceIDs: number[], range: TimeRange): Promise<AssignmentWithMakerspace[]> {
  if (makerspaceIDs.length === 0) {
    return [];
  }
  return await knex("ShiftAssignments as sa")
    .join("Shifts as s", "s.id", "sa.shiftID")
    .join("Users as u", "u.id", "sa.userID")
    .select("sa.*", "s.makerspaceID", { shiftTitle: "s.title" })
    .whereIn("s.makerspaceID", makerspaceIDs)
    .andWhere("u.archived", false)
    .andWhere("sa.endTime", ">", range.start)
    .andWhere("sa.startTime", "<", range.end)
    .orderBy("sa.startTime");
}

/** Shifts touching the range in the given makerspaces */
export async function getShiftsInRange(makerspaceIDs: number[], range: TimeRange): Promise<ShiftRow[]> {
  if (makerspaceIDs.length === 0) {
    return [];
  }
  return await knex("Shifts")
    .select()
    .whereIn("makerspaceID", makerspaceIDs)
    .andWhere("endTime", ">", range.start)
    .andWhere("startTime", "<", range.end)
    .orderBy("startTime");
}
