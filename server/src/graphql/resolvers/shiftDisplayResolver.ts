import { GraphQLError } from "graphql";
import { ApolloContext, CurrentUser } from "../../context.js";
import * as ShiftRepo from "../../database/repositories/Shifts/ShiftRepository.js";
import * as ShiftDisplayRepo from "../../database/repositories/Shifts/ShiftDisplayRepository.js";
import * as UserRepo from "../../database/repositories/Users/UserRepository.js";
import * as MakerspaceRepo from "../../database/repositories/Makerspaces/MakerspaceRespository.js";
import { openSegmentsAhead, selectCurrent, selectUpcoming } from "../../shifts/shiftDisplayLogic.js";
import { displayFirstName } from "../../users/preferredName.js";

const DEFAULT_LOOKAHEAD_MINUTES = 60;
const MAX_LOOKAHEAD_MINUTES = 24 * 60;

function lookaheadMs(minutes?: number | null): number {
  const value = minutes ?? DEFAULT_LOOKAHEAD_MINUTES;
  if (!Number.isFinite(value) || value < 1 || value > MAX_LOOKAHEAD_MINUTES) {
    throw new GraphQLError(`lookaheadMinutes must be between 1 and ${MAX_LOOKAHEAD_MINUTES}`);
  }
  return value * 60 * 1000;
}

/** The makerspaces the caller manages (admins manage all), or just the requested one */
async function managedMakerspaces(user: CurrentUser, makerspaceID?: number | null): Promise<Map<number, string>> {
  const all = await MakerspaceRepo.getMakerspaces(false);
  const allowed = user.admin ? all : all.filter((m) => user.manager.includes(m.id));
  const selected = makerspaceID === undefined || makerspaceID === null ? allowed : allowed.filter((m) => m.id === Number(makerspaceID));
  return new Map(selected.map((m) => [m.id, m.name]));
}

const ShiftDisplayResolver = {
  Query: {
    onShiftNow: async (_parent: any, args: { makerspaceID: number }) => {
      const now = new Date();
      const assignments = (await ShiftDisplayRepo.getAssignmentsInRange([args.makerspaceID], { start: now, end: new Date(now.getTime() + 1) }))
        .map((a) => ({ ...a, start: a.startTime, end: a.endTime }));
      const current = selectCurrent(assignments, now);

      const seen = new Set<number>();
      const staff = [];
      for (const a of current) {
        if (seen.has(a.userID)) {
          continue;
        }
        seen.add(a.userID);
        const user = await UserRepo.getUserByID(a.userID);
        const tags = await ShiftRepo.getUserTags(a.userID, args.makerspaceID);
        staff.push({
          userID: user.id,
          firstName: displayFirstName(user),
          pronouns: user.pronouns ?? null,
          profilePicture: user.profilePictureID ?? null,
          lastInitial: (user.lastName ?? "").charAt(0).toUpperCase(),
          tags: tags.map((t) => t.name)
        });
      }
      return staff;
    },

    shiftOverview: async (
      _parent: any,
      args: { makerspaceID?: number | null, lookaheadMinutes?: number | null },
      { isManager }: ApolloContext
    ) => isManager(async (user: CurrentUser) => {
      const windowMs = lookaheadMs(args.lookaheadMinutes);
      const now = new Date();
      const horizon = new Date(now.getTime() + windowMs);

      const makerspaces = await managedMakerspaces(user, args.makerspaceID);
      if (args.makerspaceID !== undefined && args.makerspaceID !== null && makerspaces.size === 0) {
        throw new GraphQLError(`Insufficent Privilege | Not Manager of Makerspace ${args.makerspaceID}`);
      }
      const ids = [...makerspaces.keys()];

      const assignments = await ShiftDisplayRepo.getAssignmentsInRange(ids, { start: now, end: horizon });
      const toEntry = (a: ShiftDisplayRepo.AssignmentWithMakerspace) => ({
        assignmentID: a.id,
        makerspaceID: a.makerspaceID,
        makerspaceName: makerspaces.get(a.makerspaceID) ?? "",
        shiftTitle: a.shiftTitle,
        start: a.startTime,
        end: a.endTime,
        status: a.status,
        userID: a.userID
      });

      const display = assignments.map((a) => ({ ...a, start: a.startTime, end: a.endTime }));
      const withUser = async (rows: typeof display) => Promise.all(rows.map(async (a) => ({
        ...toEntry(a),
        user: await UserRepo.getUserByID(a.userID)
      })));

      const shifts = await ShiftDisplayRepo.getShiftsInRange(ids, { start: now, end: horizon });
      const shiftAssignments = await ShiftRepo.getAssignmentsForShifts(shifts.map((s) => s.id));
      const openShifts = [];
      for (const shift of shifts) {
        const mine = shiftAssignments.filter((a) => a.shiftID === shift.id).map((a) => ({ start: a.startTime, end: a.endTime }));
        const segments = openSegmentsAhead({ start: shift.startTime, end: shift.endTime, assignments: mine }, now, horizon);
        const requiredTag = shift.requiredTagID === null ? null : (await ShiftRepo.getTagByID(shift.requiredTagID)) ?? null;
        for (const segment of segments) {
          openShifts.push({
            shiftID: shift.id,
            makerspaceID: shift.makerspaceID,
            makerspaceName: makerspaces.get(shift.makerspaceID) ?? "",
            title: shift.title,
            requiredTag,
            start: segment.start,
            end: segment.end,
            uncoveredNow: segment.start.getTime() <= now.getTime()
          });
        }
      }
      // Gaps happening right now first, then soonest
      openShifts.sort((a, b) => Number(b.uncoveredNow) - Number(a.uncoveredNow) || a.start.getTime() - b.start.getTime());

      return {
        now,
        current: await withUser(selectCurrent(display, now)),
        upcoming: await withUser(selectUpcoming(display, now, windowMs)),
        openShifts
      };
    })
  }
};

export default ShiftDisplayResolver;
