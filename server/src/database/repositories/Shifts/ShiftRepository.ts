import type { Knex } from "knex";
import { knex } from "../../knex/index.js";
import {
  ShiftAssignmentRow,
  ShiftAssignmentStatus,
  ShiftRepeat,
  ShiftRow,
  ShiftSeriesRow,
  ShiftTagRow
} from "../../knex/tables.js";
import { TimeRange } from "../../../shifts/shiftLogic.js";

// ---------- Tags ----------

export async function getTags(makerspaceID: number): Promise<ShiftTagRow[]> {
  return await knex("ShiftTags").select().where({ makerspaceID }).orderBy("name");
}

export async function getTagByID(id: number): Promise<ShiftTagRow | undefined> {
  return await knex("ShiftTags").select().where({ id }).first();
}

export async function createTag(makerspaceID: number, name: string): Promise<ShiftTagRow> {
  return (await knex("ShiftTags").insert({ makerspaceID, name }).returning("*"))[0];
}

export async function deleteTag(id: number): Promise<number> {
  return await knex("ShiftTags").delete().where({ id });
}

export async function getUserTags(userID: number, makerspaceID?: number): Promise<ShiftTagRow[]> {
  let query = knex("UserShiftTags as ust")
    .join("ShiftTags as st", "st.id", "ust.tagID")
    .select("st.*")
    .where("ust.userID", userID);
  if (makerspaceID !== undefined) {
    query = query.andWhere("st.makerspaceID", makerspaceID);
  }
  return await query.orderBy("st.name");
}

/** Replaces the user's tags within one makerspace */
export async function setUserTags(userID: number, makerspaceID: number, tagIDs: number[]): Promise<void> {
  await knex.transaction(async (trx) => {
    const makerspaceTagIDs = (await trx("ShiftTags").select("id").where({ makerspaceID })).map((t) => t.id);
    await trx("UserShiftTags").delete().where({ userID }).whereIn("tagID", makerspaceTagIDs);
    const valid = tagIDs.filter((id) => makerspaceTagIDs.includes(id));
    if (valid.length > 0) {
      await trx("UserShiftTags").insert(valid.map((tagID) => ({ userID, tagID })));
    }
  });
}

export async function userHasTag(userID: number, tagID: number): Promise<boolean> {
  return !!(await knex("UserShiftTags").select().where({ userID, tagID }).first());
}

/** IDs of non-archived staff and managers of a makerspace */
export async function getSchedulableUserIDs(makerspaceID: number): Promise<number[]> {
  const rows = await knex("Users")
    .select("Users.id")
    .where("Users.archived", false)
    .andWhere((q) => q
      .whereIn("Users.id", knex("Staff").select("userID").where({ makerspaceID }))
      .orWhereIn("Users.id", knex("Managers").select("userID").where({ makerspaceID })));
  return rows.map((r) => r.id);
}

// ---------- Shifts ----------

export async function getShiftByID(id: number): Promise<ShiftRow | undefined> {
  return await knex("Shifts").select().where({ id }).first();
}

/** Shifts overlapping the range. If onlyForUserID is given, only shifts that user has time on. */
export async function getShifts(makerspaceID: number, range: TimeRange, onlyForUserID?: number): Promise<ShiftRow[]> {
  let query = knex("Shifts")
    .select("Shifts.*")
    .where("Shifts.makerspaceID", makerspaceID)
    .andWhere("Shifts.endTime", ">", range.start)
    .andWhere("Shifts.startTime", "<", range.end);

  if (onlyForUserID !== undefined) {
    query = query.whereExists(
      knex("ShiftAssignments").select(knex.raw("1")).whereRaw('"ShiftAssignments"."shiftID" = "Shifts"."id"').andWhere("userID", onlyForUserID)
    );
  }

  return await query.orderBy("Shifts.startTime").limit(1000);
}

export async function createShifts(
  makerspaceID: number,
  occurrences: TimeRange[],
  fields: { title: string, notes: string, requiredTagID: number | null },
  series?: { repeat: ShiftRepeat, repeatUntil: Date }
): Promise<{ shifts: ShiftRow[], series?: ShiftSeriesRow }> {
  return await knex.transaction(async (trx) => {
    let seriesRow: ShiftSeriesRow | undefined;
    if (series) {
      seriesRow = (await trx("ShiftSeries").insert({ makerspaceID, repeat: series.repeat, repeatUntil: series.repeatUntil }).returning("*"))[0];
    }

    const shifts = await trx("Shifts")
      .insert(occurrences.map((o) => ({
        makerspaceID,
        seriesID: seriesRow?.id ?? null,
        title: fields.title,
        notes: fields.notes,
        startTime: o.start,
        endTime: o.end,
        requiredTagID: fields.requiredTagID
      })))
      .returning("*");

    return { shifts, series: seriesRow };
  });
}

export async function updateShift(
  id: number,
  fields: Partial<Pick<ShiftRow, "title" | "notes" | "startTime" | "endTime" | "requiredTagID">>
): Promise<ShiftRow | undefined> {
  if (Object.keys(fields).length > 0) {
    await knex("Shifts").update(fields).where({ id });
  }
  return await getShiftByID(id);
}

/** Shifts in the same series as the given shift. If onlyFollowing, only this shift and later ones. */
export async function getSeriesShifts(shift: ShiftRow, onlyFollowing: boolean): Promise<ShiftRow[]> {
  if (shift.seriesID === null) {
    return [shift];
  }
  let query = knex("Shifts").select().where({ seriesID: shift.seriesID });
  if (onlyFollowing) {
    query = query.andWhere("startTime", ">=", shift.startTime);
  }
  return await query.orderBy("startTime");
}

export async function deleteShifts(ids: number[]): Promise<number> {
  if (ids.length === 0) {
    return 0;
  }
  return await knex("Shifts").delete().whereIn("id", ids);
}

// ---------- Assignments ----------

export async function getAssignmentByID(id: number): Promise<ShiftAssignmentRow | undefined> {
  return await knex("ShiftAssignments").select().where({ id }).first();
}

export async function getAssignmentsForShifts(shiftIDs: number[]): Promise<ShiftAssignmentRow[]> {
  if (shiftIDs.length === 0) {
    return [];
  }
  return await knex("ShiftAssignments").select().whereIn("shiftID", shiftIDs).orderBy("startTime");
}

/** All of a user's assignments in a makerspace that touch the range */
export async function getUserAssignments(userID: number, makerspaceID: number, range: TimeRange): Promise<ShiftAssignmentRow[]> {
  return await knex("ShiftAssignments as sa")
    .join("Shifts as s", "s.id", "sa.shiftID")
    .select("sa.*")
    .where("sa.userID", userID)
    .andWhere("s.makerspaceID", makerspaceID)
    .andWhere("sa.endTime", ">", range.start)
    .andWhere("sa.startTime", "<", range.end)
    .orderBy("sa.startTime");
}

export interface CalendarAssignment {
  id: number;
  start: Date;
  end: Date;
  status: ShiftAssignmentStatus;
  title: string;
  notes: string;
  makerspaceName: string;
}

/** A user's assignments across every makerspace that touch the range, with what a calendar entry needs */
export async function getUserCalendarAssignments(userID: number, range: TimeRange): Promise<CalendarAssignment[]> {
  const rows = await knex("ShiftAssignments as sa")
    .join("Shifts as s", "s.id", "sa.shiftID")
    .join("Makerspaces as m", "m.id", "s.makerspaceID")
    .select("sa.id", "sa.startTime", "sa.endTime", "sa.status", "s.title", "s.notes", "m.name as makerspaceName")
    .where("sa.userID", userID)
    .andWhere("sa.endTime", ">", range.start)
    .andWhere("sa.startTime", "<", range.end)
    .orderBy("sa.startTime");
  return rows.map((r) => ({
    id: r.id, start: r.startTime, end: r.endTime, status: r.status, title: r.title, notes: r.notes, makerspaceName: r.makerspaceName
  }));
}

// ---------- Calendar feed tokens ----------

export async function getCalendarToken(userID: number): Promise<string | undefined> {
  return (await knex("ShiftCalendarTokens").select("token").where({ userID }).first())?.token;
}

/** Creates the user's token, replacing any existing one so the old subscription URL stops working */
export async function setCalendarToken(userID: number, token: string): Promise<void> {
  await knex("ShiftCalendarTokens")
    .insert({ userID, token })
    .onConflict("userID")
    .merge({ token, createdAt: knex.fn.now() as unknown as Date });
}

export async function deleteCalendarToken(userID: number): Promise<number> {
  return await knex("ShiftCalendarTokens").delete().where({ userID });
}

export async function getUserIDByCalendarToken(token: string): Promise<number | undefined> {
  return (await knex("ShiftCalendarTokens").select("userID").where({ token }).first())?.userID;
}

export async function deleteAssignment(id: number): Promise<number> {
  return await knex("ShiftAssignments").delete().where({ id });
}

export async function setAssignmentStatus(id: number, status: ShiftAssignmentStatus): Promise<ShiftAssignmentRow | undefined> {
  await knex("ShiftAssignments").update({ status }).where({ id });
  return await getAssignmentByID(id);
}

type Trx = Knex.Transaction;

/** Removes the range from the given assignments, trimming (or splitting) any that only partly overlap it */
async function cutRange(trx: Trx, shiftID: number, existing: ShiftAssignmentRow[], range: TimeRange): Promise<void> {
  for (const a of existing) {
    const hasLeft = a.startTime.getTime() < range.start.getTime();
    const hasRight = a.endTime.getTime() > range.end.getTime();
    if (hasLeft) {
      await trx("ShiftAssignments").update({ endTime: range.start }).where({ id: a.id });
      if (hasRight) {
        await trx("ShiftAssignments").insert({ shiftID, userID: a.userID, startTime: range.end, endTime: a.endTime, status: a.status });
      }
    } else if (hasRight) {
      await trx("ShiftAssignments").update({ startTime: range.end }).where({ id: a.id });
    } else {
      await trx("ShiftAssignments").delete().where({ id: a.id });
    }
  }
}

async function overlappingAssignments(trx: Trx, shiftID: number, range: TimeRange): Promise<ShiftAssignmentRow[]> {
  return await trx("ShiftAssignments")
    .select()
    .where({ shiftID })
    .andWhere("endTime", ">", range.start)
    .andWhere("startTime", "<", range.end);
}

/** Makes the range of a shift claimable again. Returns the assignments that were affected (before trimming). */
export async function clearRange(shiftID: number, range: TimeRange): Promise<ShiftAssignmentRow[]> {
  return await knex.transaction(async (trx) => {
    await trx("Shifts").select("id").where({ id: shiftID }).forUpdate().first();
    const existing = await overlappingAssignments(trx, shiftID, range);
    await cutRange(trx, shiftID, existing, range);
    return existing;
  });
}

/** After a shift's times change, drop/trim assignments that now fall outside it */
export async function trimAssignmentsToShift(shift: ShiftRow): Promise<void> {
  await knex.transaction(async (trx) => {
    await trx("ShiftAssignments").delete().where({ shiftID: shift.id })
      .andWhere((q) => q.where("endTime", "<=", shift.startTime).orWhere("startTime", ">=", shift.endTime));
    await trx("ShiftAssignments").update({ startTime: shift.startTime }).where({ shiftID: shift.id }).andWhere("startTime", "<", shift.startTime);
    await trx("ShiftAssignments").update({ endTime: shift.endTime }).where({ shiftID: shift.id }).andWhere("endTime", ">", shift.endTime);
  });
}

export class ShiftConflictError extends Error { }

/**
 * Gives a user the range of a shift. The shift row is locked so simultaneous claims can't overlap.
 * With replace, any existing assignments in the range are removed (trimmed if they only partly overlap);
 * otherwise an overlap with someone else's time is a conflict.
 * A user can never be assigned to two overlapping shifts at once.
 * Returns the new assignment and whichever assignments were displaced.
 */
export async function assignRange(
  shiftID: number,
  userID: number,
  range: TimeRange,
  status: ShiftAssignmentStatus,
  replace: boolean
): Promise<{ assignment: ShiftAssignmentRow, displaced: ShiftAssignmentRow[] }> {
  return await knex.transaction(async (trx) => {
    await trx("Shifts").select("id").where({ id: shiftID }).forUpdate().first();

    const existing = await overlappingAssignments(trx, shiftID, range);

    if (existing.length > 0 && !replace) {
      throw new ShiftConflictError("Part of that time has already been claimed");
    }

    const selfConflict = await trx("ShiftAssignments")
      .select()
      .where({ userID })
      .whereNot({ shiftID })
      .andWhere("endTime", ">", range.start)
      .andWhere("startTime", "<", range.end)
      .first();
    if (selfConflict) {
      throw new ShiftConflictError("That time overlaps another shift this person is already working");
    }

    await cutRange(trx, shiftID, existing, range);

    // Merge with an adjacent assignment by the same person so a shift doesn't fragment
    const touching = await trx("ShiftAssignments")
      .select()
      .where({ shiftID, userID, status })
      .andWhere((q) => q.where("endTime", range.start).orWhere("startTime", range.end));

    let start = range.start;
    let end = range.end;
    for (const t of touching) {
      if (t.endTime.getTime() === range.start.getTime()) {
        start = t.startTime;
      } else {
        end = t.endTime;
      }
      await trx("ShiftAssignments").delete().where({ id: t.id });
    }

    const assignment = (await trx("ShiftAssignments").insert({ shiftID, userID, startTime: start, endTime: end, status }).returning("*"))[0];
    return { assignment, displaced: existing };
  });
}
