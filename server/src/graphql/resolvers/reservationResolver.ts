import { ApolloContext } from "../../context.js"
import { ReservationRow } from "../../database/knex/tables.js";
import * as ReservationRepo from "../../database/repositories/Equipment/ReservationRepository.js"
import * as EquipmentRepo from "../../database/repositories/Equipment/EquipmentRepository.js";
import * as UserRepo from "../../database/repositories/Users/UserRepository.js";
import * as RoomRepo from "../../database/repositories/Rooms/RoomRepository.js";
import * as AccessCheckRepo from "../../database/repositories/Equipment/AccessChecksRepository.js"
import { GraphQLError } from "graphql";
import { notifyReservationRequest } from "../../integrations/slack/slack.js";
import { getUserEmail } from "../../users/userEmail.js";
import { send_reservation_status_email } from "../../integrations/email/email.js";
import { displayFirstName } from "../../users/preferredName.js";
import * as HoursRepo from "../../database/repositories/Makerspaces/MakerspaceHoursRepository.js";
import { fitsOpenHours, meetsReservationLeadTime, parseReservationBlocks, processReservationAnswers } from "../../reservations/reservationForm.js";

const ReservationResolver = {
  Reservation: {
    equipment: async (
      parent: ReservationRow
    ) => {
      return await EquipmentRepo.getEquipmentByID(parent.equipmentID);
    },

    user: async (
      parent: ReservationRow,
      _args: any,
      { ifStaffOrSelf }: ApolloContext
    ) => {
      try {
        return ifStaffOrSelf(parent.userID, async (_user) => (
          await UserRepo.getUserByID(parent.userID)
        ))
      } catch (_e) {
        return undefined
      }
    },

    description: async (
      parent: ReservationRow,
      _args: any,
      { ifStaffOrSelf }: ApolloContext
    ) => {
      try {
        return ifStaffOrSelf(parent.userID, async (_user) => (
          parent.description
        ))
      } catch {
        return undefined
      }
    },

    answers: async (
      parent: ReservationRow,
      _args: any,
      { ifStaffOrSelf }: ApolloContext
    ) => {
      try {
        return await ifStaffOrSelf(parent.userID, async (_user) => (
          parent.answers
        ))
      } catch {
        return undefined
      }
    }
  },

  Query: {
    reservation: async (
      _parent: any,
      args: {
        id: number
      },
      _context: any
    ) => {
      return await ReservationRepo.getReservationById(args.id);
    },

    reservations: async (
      _parent: any,
      args: {
        range?: {
          start: string,
          end: string
        },
        equipmentIDs?: number[]
      },
      _context: any
    ) => {
      return await ReservationRepo.getReservationsFlexibly(args.range, args.equipmentIDs);
    }
  },

  Mutation: {
    createReservation: async (
      _parent: any,
      args: {
        userID: number,
        equipmentID: number,
        start: string,
        end: string,
        description?: string,
        approved?: boolean,
        answers?: string
      },
      { ifAuthenticated }: ApolloContext
    ) => ifAuthenticated(async (user) => {
      const equipment = await EquipmentRepo.getEquipmentByID(args.equipmentID);
      const room = await RoomRepo.getRoomByID(equipment.roomID);

      if (user.archived) {
        throw new GraphQLError("Arhcived users cannot create reservations");
      }

      if (!equipment.schedulable && !(equipment.byReservationOnly && (user.manager.includes(room?.makerspaceID ?? -1) || user.admin))) {
        throw new GraphQLError("This equipment cannot be reserved");
      }

      if (args.approved && !(user.manager.includes(room?.makerspaceID ?? -1) || user.admin)) {
        throw new GraphQLError("Only managers can create approved resrvations");
      }

      if (!(user.manager.includes(room?.makerspaceID ?? -1) || user.admin)
        && (
          !(await EquipmentRepo.hasTrainingModules(user.id, args.equipmentID))
          || (
            equipment.requiresInPerson && !(await AccessCheckRepo.hasApprovedAccessCheck(user.id, args.equipmentID))
          )
        )
      ) {
        throw new GraphQLError("User attempting to make reservation has incomplete trainings or access checks");
      }

      if (!(user.manager.includes(room?.makerspaceID ?? -1) || user.admin)
        && !meetsReservationLeadTime(new Date(args.start), new Date(), equipment.reservationLeadDays ?? 3)
      ) {
        throw new GraphQLError(`Reservations must be made at least ${equipment.reservationLeadDays} days in advance`);
      }

      let submitted: Record<string, unknown> = {};
      try {
        submitted = args.answers ? JSON.parse(args.answers) : {};
      } catch {
        throw new GraphQLError("Invalid reservation answers");
      }
      const processed = processReservationAnswers(parseReservationBlocks(equipment.reservationForm), submitted ?? {});
      if (!processed.ok) {
        throw new GraphQLError(processed.message);
      }

      let approved = args.approved;
      if (!approved && equipment.reservationAutoApprove && room?.makerspaceID !== undefined && room?.makerspaceID !== null) {
        approved = await qualifiesForAutoApproval(equipment.id, room.makerspaceID, args.start, args.end);
      }

      const result = await ReservationRepo.createReservation(args.userID, args.equipmentID, args.start, args.end, args.description, approved, JSON.stringify(processed.answers));
      if (!result.approved) {
        notifyReservationRequest(result, equipment, room?.makerspaceID ?? -1, user, processed.answers);
      }
      return result;
    }),

    setReservationApproval: async (
      _parent: any,
      args: {
        id: number,
        approve: boolean,
        note?: string
      },
      { isManager }: ApolloContext // Should really be isManagerFor
    ) => isManager(async (_user) => {
      const result = await ReservationRepo.setReservationApproval(args.id, args.approve);
      if (result && args.approve) {
        await emailReservationHolder(result, "approved", args.note);
      }
      return result;
    }),

    deleteReservation: async (
      _parent: any,
      args: {
        id: number,
        note?: string
      },
      { ifManagerOrSelf }: ApolloContext // Should check if they are correct manager
    ) => {
      const target = await ReservationRepo.getReservationById(args.id);
      if (!target) {
        throw new GraphQLError(`Reservation ${args.id} does not exist`);
      }
      return ifManagerOrSelf(target.userID, async (user) => {
        const deleted = await ReservationRepo.deleteReservation(args.id);
        // Holders who cancel their own reservation don't need an email
        if (Number(user.id) !== Number(target.userID)) {
          await emailReservationHolder(target, target.approved ? "cancelled" : "denied", args.note);
        }
        return deleted;
      })
    }
  }
};

/** Auto-approval needs no overlapping reservation and the whole reservation inside the makerspace's open hours */
async function qualifiesForAutoApproval(equipmentID: number, makerspaceID: number, start: string, end: string): Promise<boolean> {
  try {
    if (await ReservationRepo.hasConflictingReservation(equipmentID, start, end)) {
      return false;
    }
    const hours = await HoursRepo.getMakerspaceHoursOnDay(new Date(start), makerspaceID);
    return fitsOpenHours(new Date(start), new Date(end), hours);
  } catch (e) {
    // Fall back to manual approval if anything about the check fails
    console.error("Failed to check reservation auto-approval", e);
    return false;
  }
}

async function emailReservationHolder(reservation: ReservationRow, status: "approved" | "denied" | "cancelled", note?: string) {
  try {
    const holder = await UserRepo.getUserByID(reservation.userID);
    const equipment = await EquipmentRepo.getEquipmentByID(reservation.equipmentID);
    await send_reservation_status_email(getUserEmail(holder), {
      status,
      firstName: displayFirstName(holder),
      equipmentName: equipment.name,
      start: Number(reservation.start),
      end: Number(reservation.end),
      note
    });
  } catch (e) {
    console.error("Failed to send reservation status email", e);
  }
}

export default ReservationResolver;