import { GraphQLError } from "graphql";
import { randomBytes } from "node:crypto";
import { ApolloContext, CurrentUser } from "../../context.js";
import { ShiftAssignmentRow, ShiftRow } from "../../database/knex/tables.js";
import * as ShiftRepo from "../../database/repositories/Shifts/ShiftRepository.js";
import * as UserRepo from "../../database/repositories/Users/UserRepository.js";
import {
  SLOT_MINUTES,
  TimeRange,
  computeOpenSegments,
  computeWarnings,
  expandOccurrences,
  getShiftLimits,
  nextWeekStart,
  startOfWeek,
  validateSlotRange
} from "../../shifts/shiftLogic.js";
import { emitShiftEvent } from "../../shifts/shiftEvents.js";

type ShiftWithAssignments = ShiftRow & { _assignments?: ShiftAssignmentRow[] };

const MAX_SHIFT_HOURS = 24;

function toRange(shift: ShiftRow): TimeRange {
  return { start: shift.startTime, end: shift.endTime };
}

function isManagerOf(user: CurrentUser, makerspaceID: number) {
  return user.admin || user.manager.includes(Number(makerspaceID));
}

async function requireShift(id: number): Promise<ShiftRow> {
  const shift = await ShiftRepo.getShiftByID(id);
  if (!shift) {
    throw new GraphQLError(`Shift ${id} does not exist`);
  }
  return shift;
}

async function requireAssignment(id: number) {
  const assignment = await ShiftRepo.getAssignmentByID(id);
  if (!assignment) {
    throw new GraphQLError(`Shift assignment ${id} does not exist`);
  }
  return { assignment, shift: await requireShift(assignment.shiftID) };
}

/** The user must be able to work shifts in this makerspace (staff, manager, or admin) */
async function requireStaffMember(userID: number, makerspaceID: number) {
  const target = await UserRepo.getUserByIDOrUndefined(userID);
  if (!target) {
    throw new GraphQLError(`User ${userID} does not exist`);
  }
  if (target.archived) {
    throw new GraphQLError("Archived users cannot be scheduled");
  }
  if (!target.admin) {
    const [staff, manager] = await Promise.all([UserRepo.getUserStaffPerms(userID), UserRepo.getUserManagerPerms(userID)]);
    if (!staff.includes(makerspaceID) && !manager.includes(makerspaceID)) {
      throw new GraphQLError("That person is not staff in this makerspace");
    }
  }
}

async function requireValidTag(tagID: number | null | undefined, makerspaceID: number) {
  if (tagID === null || tagID === undefined) {
    return;
  }
  const tag = await ShiftRepo.getTagByID(tagID);
  if (!tag || tag.makerspaceID !== makerspaceID) {
    throw new GraphQLError("That tag does not belong to this makerspace");
  }
}

function requireValidTimes(start: Date, end: Date) {
  if (!(end.getTime() > start.getTime())) {
    throw new GraphQLError("A shift must end after it starts");
  }
  if (end.getTime() - start.getTime() > MAX_SHIFT_HOURS * 3600 * 1000) {
    throw new GraphQLError(`A single shift can be at most ${MAX_SHIFT_HOURS} hours`);
  }
}

async function warningsFor(userID: number, makerspaceID: number, range: TimeRange) {
  const limits = getShiftLimits();
  const windowStart = startOfWeek(range.start, limits.timeZone);
  const windowEnd = nextWeekStart(startOfWeek(new Date(range.end.getTime() - 1), limits.timeZone), limits.timeZone);
  const assignments = await ShiftRepo.getUserAssignments(userID, makerspaceID, { start: windowStart, end: windowEnd });
  return computeWarnings(assignments.map((a) => ({ start: a.startTime, end: a.endTime })), limits);
}

async function assignResult(shift: ShiftRow, assignment: ShiftAssignmentRow) {
  return {
    assignment,
    warnings: await warningsFor(assignment.userID, shift.makerspaceID, { start: assignment.startTime, end: assignment.endTime })
  };
}

/** Resolves an optional start/end to a range within the shift (defaulting to the whole shift) */
function requestedRange(shift: ShiftRow, start?: Date | null, end?: Date | null): TimeRange {
  const range = { start: start ?? shift.startTime, end: end ?? shift.endTime };
  const problem = validateSlotRange(toRange(shift), range);
  if (problem) {
    throw new GraphQLError(problem);
  }
  return range;
}

async function conflictAware<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof ShiftRepo.ShiftConflictError) {
      throw new GraphQLError(e.message);
    }
    throw e;
  }
}

const ShiftsResolver = {
  Shift: {
    seriesID: (parent: ShiftRow) => parent.seriesID,
    start: (parent: ShiftRow) => parent.startTime,
    end: (parent: ShiftRow) => parent.endTime,
    requiredTag: async (parent: ShiftRow) => (
      parent.requiredTagID === null ? null : (await ShiftRepo.getTagByID(parent.requiredTagID)) ?? null
    ),
    assignments: async (parent: ShiftWithAssignments) => (
      parent._assignments ?? await ShiftRepo.getAssignmentsForShifts([parent.id])
    ),
    openSegments: async (parent: ShiftWithAssignments) => {
      const assignments = parent._assignments ?? await ShiftRepo.getAssignmentsForShifts([parent.id]);
      return computeOpenSegments(toRange(parent), assignments.map((a) => ({ start: a.startTime, end: a.endTime })));
    }
  },

  ShiftAssignment: {
    start: (parent: ShiftAssignmentRow) => parent.startTime,
    end: (parent: ShiftAssignmentRow) => parent.endTime,
    user: async (parent: ShiftAssignmentRow) => await UserRepo.getUserByIDOrUndefined(parent.userID)
  },

  Query: {
    shiftSettings: (_parent: any, _args: any, { ifAuthenticated }: ApolloContext) => ifAuthenticated(() => {
      const limits = getShiftLimits();
      return { ...limits, slotMinutes: SLOT_MINUTES };
    }),

    shifts: async (
      _parent: any,
      args: { makerspaceID: number, start: Date, end: Date, mineOnly?: boolean },
      { isStaffFor }: ApolloContext
    ) => isStaffFor(args.makerspaceID, async (user: CurrentUser) => {
      const shifts = await ShiftRepo.getShifts(args.makerspaceID, { start: args.start, end: args.end }, args.mineOnly ? user.id : undefined);
      const assignments = await ShiftRepo.getAssignmentsForShifts(shifts.map((s) => s.id));
      return shifts.map((s): ShiftWithAssignments => ({ ...s, _assignments: assignments.filter((a) => a.shiftID === s.id) }));
    }),

    shiftTags: async (_parent: any, args: { makerspaceID: number }, { isStaffFor }: ApolloContext) => (
      isStaffFor(args.makerspaceID, () => ShiftRepo.getTags(args.makerspaceID))
    ),

    shiftStaff: async (_parent: any, args: { makerspaceID: number }, { isStaffFor }: ApolloContext) => (
      isStaffFor(args.makerspaceID, async () => {
        const ids = await ShiftRepo.getSchedulableUserIDs(args.makerspaceID);
        return await Promise.all(ids.map((id) => UserRepo.getUserByID(id)));
      })
    ),

    userShiftTags: async (_parent: any, args: { userID: number, makerspaceID: number }, { isStaffFor }: ApolloContext) => (
      isStaffFor(args.makerspaceID, () => ShiftRepo.getUserTags(args.userID, args.makerspaceID))
    ),

    myShiftCalendarToken: (_parent: any, _args: any, { ifAuthenticated }: ApolloContext) => ifAuthenticated(
      async (user: CurrentUser) => (await ShiftRepo.getCalendarToken(user.id)) ?? null
    ),

    shiftWarnings: async (
      _parent: any,
      args: { makerspaceID: number, start: Date, end: Date, userID?: number | null },
      { isStaffFor }: ApolloContext
    ) => isStaffFor(args.makerspaceID, async (user: CurrentUser) => {
      const targetID = args.userID ?? user.id;
      if (targetID !== user.id && !isManagerOf(user, args.makerspaceID)) {
        throw new GraphQLError("Only managers can see other people's shift warnings");
      }
      return await warningsFor(targetID, args.makerspaceID, { start: args.start, end: args.end });
    })
  },

  Mutation: {
    createShift: async (
      _parent: any,
      args: {
        input: {
          makerspaceID: number, start: Date, end: Date, title?: string | null, notes?: string | null,
          requiredTagID?: number | null, assignedUserID?: number | null, repeat?: "WEEKLY" | null, repeatUntil?: Date | null
        }
      },
      { isManagerFor }: ApolloContext
    ) => isManagerFor(args.input.makerspaceID, async (user: CurrentUser) => {
      const input = args.input;
      requireValidTimes(input.start, input.end);
      await requireValidTag(input.requiredTagID, input.makerspaceID);
      if (input.assignedUserID !== undefined && input.assignedUserID !== null) {
        await requireStaffMember(input.assignedUserID, input.makerspaceID);
      }

      const limits = getShiftLimits();
      let occurrences: TimeRange[] = [{ start: input.start, end: input.end }];
      let series: { repeat: "WEEKLY", repeatUntil: Date } | undefined;
      if (input.repeat) {
        if (!input.repeatUntil) {
          throw new GraphQLError("A repeating shift needs a repeat-until date");
        }
        occurrences = expandOccurrences(input.start, input.end, input.repeat, input.repeatUntil, limits.timeZone);
        series = { repeat: input.repeat, repeatUntil: input.repeatUntil };
        if (occurrences.length > 1 && occurrences[occurrences.length - 1].start.getTime() < input.repeatUntil.getTime()
          && occurrences.length >= 400) {
          throw new GraphQLError("Too many repeats; choose an earlier end date");
        }
      }

      const { shifts } = await ShiftRepo.createShifts(
        input.makerspaceID,
        occurrences,
        { title: input.title ?? "", notes: input.notes ?? "", requiredTagID: input.requiredTagID ?? null },
        series
      );

      for (const shift of shifts) {
        emitShiftEvent({ type: "shift.created", shift, actorID: user.id });
        if (input.assignedUserID !== undefined && input.assignedUserID !== null) {
          const status = input.assignedUserID === user.id ? "accepted" : "pending";
          const { assignment } = await conflictAware(() =>
            ShiftRepo.assignRange(shift.id, input.assignedUserID!, toRange(shift), status, false)
          );
          emitShiftEvent({ type: "shift.assigned", shift, assignment, actorID: user.id });
        }
      }

      return shifts;
    }),

    updateShift: async (
      _parent: any,
      args: { id: number, input: { title?: string | null, notes?: string | null, start?: Date | null, end?: Date | null, requiredTagID?: number | null } },
      { isManagerFor }: ApolloContext
    ) => {
      const existing = await requireShift(args.id);
      return isManagerFor(existing.makerspaceID, async (user: CurrentUser) => {
        const input = args.input;
        const fields: Partial<ShiftRow> = {};
        if (input.title !== undefined && input.title !== null) fields.title = input.title;
        if (input.notes !== undefined && input.notes !== null) fields.notes = input.notes;
        if ("requiredTagID" in input) {
          await requireValidTag(input.requiredTagID, existing.makerspaceID);
          fields.requiredTagID = input.requiredTagID ?? null;
        }
        const timesChanged = (input.start && input.start.getTime() !== existing.startTime.getTime())
          || (input.end && input.end.getTime() !== existing.endTime.getTime());
        if (input.start) fields.startTime = input.start;
        if (input.end) fields.endTime = input.end;
        requireValidTimes(fields.startTime ?? existing.startTime, fields.endTime ?? existing.endTime);

        const shift = (await ShiftRepo.updateShift(args.id, fields))!;
        if (timesChanged) {
          await ShiftRepo.trimAssignmentsToShift(shift);
        }
        emitShiftEvent({ type: "shift.updated", shift, actorID: user.id });
        return shift;
      });
    },

    deleteShift: async (
      _parent: any,
      args: { id: number, scope?: "THIS" | "THIS_AND_FOLLOWING" | "ALL" | null },
      { isManagerFor }: ApolloContext
    ) => {
      const target = await requireShift(args.id);
      return isManagerFor(target.makerspaceID, async (user: CurrentUser) => {
        const scope = args.scope ?? "THIS";
        const shifts = scope === "THIS" ? [target] : await ShiftRepo.getSeriesShifts(target, scope === "THIS_AND_FOLLOWING");
        const count = await ShiftRepo.deleteShifts(shifts.map((s) => s.id));
        for (const shift of shifts) {
          emitShiftEvent({ type: "shift.deleted", shift, actorID: user.id });
        }
        return count;
      });
    },

    assignShift: async (
      _parent: any,
      args: { shiftID: number, userID: number, start?: Date | null, end?: Date | null },
      { isManagerFor }: ApolloContext
    ) => {
      const shift = await requireShift(args.shiftID);
      return isManagerFor(shift.makerspaceID, async (user: CurrentUser) => {
        await requireStaffMember(args.userID, shift.makerspaceID);
        const range = requestedRange(shift, args.start, args.end);
        const status = args.userID === user.id ? "accepted" : "pending";
        const { assignment, displaced } = await conflictAware(() => ShiftRepo.assignRange(shift.id, args.userID, range, status, true));
        for (const old of displaced) {
          if (old.userID !== args.userID) {
            emitShiftEvent({ type: "shift.released", shift, assignment: old, actorID: user.id });
          }
        }
        emitShiftEvent({ type: "shift.assigned", shift, assignment, actorID: user.id });
        return await assignResult(shift, assignment);
      });
    },

    releaseShift: async (
      _parent: any,
      args: { shiftID: number, start?: Date | null, end?: Date | null },
      { isManagerFor }: ApolloContext
    ) => {
      const shift = await requireShift(args.shiftID);
      return isManagerFor(shift.makerspaceID, async (user: CurrentUser) => {
        const range = requestedRange(shift, args.start, args.end);
        const released = await ShiftRepo.clearRange(shift.id, range);
        for (const assignment of released) {
          emitShiftEvent({ type: "shift.released", shift, assignment, actorID: user.id });
        }
        return shift;
      });
    },

    claimShift: async (
      _parent: any,
      args: { shiftID: number, start?: Date | null, end?: Date | null },
      { isStaffFor }: ApolloContext
    ) => {
      const shift = await requireShift(args.shiftID);
      return isStaffFor(shift.makerspaceID, async (user: CurrentUser) => {
        if (user.archived) {
          throw new GraphQLError("Archived users cannot claim shifts");
        }
        if (shift.requiredTagID !== null && !isManagerOf(user, shift.makerspaceID)
          && !(await ShiftRepo.userHasTag(user.id, shift.requiredTagID))) {
          const tag = await ShiftRepo.getTagByID(shift.requiredTagID);
          throw new GraphQLError(`Only staff with the "${tag?.name ?? "required"}" tag can claim this shift`);
        }

        let range: TimeRange;
        if (!args.start && !args.end) {
          const assignments = await ShiftRepo.getAssignmentsForShifts([shift.id]);
          const open = computeOpenSegments(toRange(shift), assignments.map((a) => ({ start: a.startTime, end: a.endTime })));
          if (open.length === 0) {
            throw new GraphQLError("There is no open time left in this shift");
          }
          if (open.length > 1) {
            throw new GraphQLError("This shift has several open gaps; choose the time to claim");
          }
          range = open[0];
        } else {
          range = requestedRange(shift, args.start, args.end);
        }

        const { assignment } = await conflictAware(() => ShiftRepo.assignRange(shift.id, user.id, range, "accepted", false));
        emitShiftEvent({ type: "shift.claimed", shift, assignment, actorID: user.id });
        return await assignResult(shift, assignment);
      });
    },

    acceptShiftAssignment: async (
      _parent: any,
      args: { id: number },
      { ifManagerOrSelf }: ApolloContext
    ) => {
      const { assignment, shift } = await requireAssignment(args.id);
      return ifManagerOrSelf(assignment.userID, async (user: CurrentUser) => {
        const updated = (await ShiftRepo.setAssignmentStatus(assignment.id, "accepted"))!;
        emitShiftEvent({ type: "shift.accepted", shift, assignment: updated, actorID: user.id });
        return updated;
      });
    },

    rejectShiftAssignment: async (
      _parent: any,
      args: { id: number },
      { ifManagerOrSelf }: ApolloContext
    ) => {
      const { assignment, shift } = await requireAssignment(args.id);
      return ifManagerOrSelf(assignment.userID, async (user: CurrentUser) => {
        await ShiftRepo.deleteAssignment(assignment.id);
        emitShiftEvent({ type: "shift.released", shift, assignment, actorID: user.id });
        return shift;
      });
    },

    createShiftTag: async (
      _parent: any,
      args: { makerspaceID: number, name: string },
      { isManagerFor }: ApolloContext
    ) => isManagerFor(args.makerspaceID, async () => {
      const name = args.name.trim();
      if (!name) {
        throw new GraphQLError("A tag needs a name");
      }
      const existing = (await ShiftRepo.getTags(args.makerspaceID)).find((t) => t.name.toLowerCase() === name.toLowerCase());
      if (existing) {
        throw new GraphQLError("That tag already exists");
      }
      return await ShiftRepo.createTag(args.makerspaceID, name);
    }),

    deleteShiftTag: async (
      _parent: any,
      args: { id: number },
      { isManagerFor }: ApolloContext
    ) => {
      const tag = await ShiftRepo.getTagByID(args.id);
      if (!tag) {
        throw new GraphQLError(`Tag ${args.id} does not exist`);
      }
      return isManagerFor(tag.makerspaceID, () => ShiftRepo.deleteTag(args.id));
    },

    regenerateShiftCalendarToken: (_parent: any, _args: any, { ifAuthenticated }: ApolloContext) => ifAuthenticated(
      async (user: CurrentUser) => {
        const token = randomBytes(32).toString("base64url");
        await ShiftRepo.setCalendarToken(user.id, token);
        return token;
      }
    ),

    revokeShiftCalendarToken: (_parent: any, _args: any, { ifAuthenticated }: ApolloContext) => ifAuthenticated(
      async (user: CurrentUser) => {
        await ShiftRepo.deleteCalendarToken(user.id);
        return true;
      }
    ),

    setUserShiftTags: async (
      _parent: any,
      args: { userID: number, makerspaceID: number, tagIDs: number[] },
      { isManagerFor }: ApolloContext
    ) => isManagerFor(args.makerspaceID, async () => {
      await requireStaffMember(args.userID, args.makerspaceID);
      await ShiftRepo.setUserTags(args.userID, args.makerspaceID, args.tagIDs);
      return await ShiftRepo.getUserTags(args.userID, args.makerspaceID);
    })
  }
};

export default ShiftsResolver;
