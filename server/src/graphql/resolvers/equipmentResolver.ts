/**
 * equipmentResolver.ts
 * GraphQL Endpoint Implementations for Equipment
 */

import * as EquipmentRepo from "../../database/repositories/Equipment/EquipmentRepository.js";
import * as EquipmentInstanceRepo from "../../database/repositories/Equipment/EquipmentInstancesRepository.js";
import * as RoomRepo from "../../database/repositories/Rooms/RoomRepository.js";
import * as ModuleRepo from "../../database/repositories/Training/ModuleRepository.js"
import { ApolloContext, CurrentUser } from "../../context.js";
import { createUnassocaitedAuditLog } from "../../database/repositories/AuditLogs/AuditLogRepository.js";
import { getUsersFullName } from "../../database/repositories/Users/UserRepository.js";
import { AccessControllerState, EquipmentRow } from "../../database/knex/tables.js";
import { EquipmentInput } from "../schemas/equipmentSchema.js";
import * as ACRepo from "../../database/repositories/Devices/AccessControllerRepository.js";
import { GraphQLError } from "graphql";
import { getToolItemTypesByEquipment } from "../../database/repositories/Store/ToolItemTypesRepository.js";
import { getToolItemInstancesByType } from "../../database/repositories/Store/ToolItemInstancesRepository.js";
import { validateReservationBlocks } from "../../reservations/reservationForm.js";


/**
 * Count loaner tool instances tied to an Equipment card via its ToolItemTypes
 * @param equipmentID Equipment card ID
 * @param available true to count AVAILABLE instances, false to count every other status (OUT, MISSING, DO NOT USE, etc.)
 */
async function countLoanerInstances(equipmentID: number, available: boolean): Promise<number> {
  const types = await getToolItemTypesByEquipment(equipmentID);
  let count = 0;
  for (const type of types) {
    const instances = await getToolItemInstancesByType(type.id);
    count += instances.filter((i) => (i.status === "AVAILABLE") === available).length;
  }
  return count;
}

const EquipmentResolvers = {

  Equipment: {
    //Map room field to Room
    room: async (parent: EquipmentRow) => {
      return await RoomRepo.getRoomByID(parent.roomID);
    },

    //Map trainingModules field to array of associated TrainingModules
    trainingModules: async (parent: EquipmentRow) => {
      return await EquipmentRepo.getModulesByEquipment(parent.id);
    },

    //True if any loaner ToolItemTypes are associated with this Equipment
    isLoanerTool: async (parent: EquipmentRow) => {
      return (await getToolItemTypesByEquipment(parent.id)).length > 0;
    },

    //Set numAvailable to number of ACS Readers that are Idle and responding
    numAvailable: async (parent: EquipmentRow) => {
      const instances = await EquipmentInstanceRepo.getInstancesByEquipment(parent.id);
      let avail = 0;
      for (let i = 0; i < instances.length; i++) {
        if (instances[i].accessControllerID === null || instances[i].accessControllerID === undefined) { continue; }
        const controller = await ACRepo.getAccessControllerByID(instances[i].accessControllerID ?? -1)
        if (controller === undefined) { continue; }
        if (controller.state === AccessControllerState.IDLE) { avail++; }
      }
      avail += await countLoanerInstances(parent.id, true);
      return avail;
    },

    //Set numInUse to number of ACS Readers that are NOT idle or are not responding
    numInUse: async (parent: EquipmentRow) => {
      const instances = await EquipmentInstanceRepo.getInstancesByEquipment(parent.id);
      let inUse = 0;
      for (let i = 0; i < instances.length; i++) {
        if (instances[i].accessControllerID === null || instances[i].accessControllerID === undefined) { continue; }
        const controller = await ACRepo.getAccessControllerByID(instances[i].accessControllerID ?? -1)
        if (controller === undefined) { continue; }
        if (controller.state !== AccessControllerState.IDLE) { inUse++; }
      }
      inUse += await countLoanerInstances(parent.id, false);
      return inUse;
    },
  },


  Query: {
    /**
     * Fetch all published Equipment
     * @returns all published Equipment
     */
    equipments: async (_parent: any, _args: any, _context: any) => {
      return await EquipmentRepo.getEquipmentWhereArchived(false);
    },

    /**
     * Fetch specific Equipment
     * @returns Equipment
     */
    equipment: async (_parent: any, args: { id: string }, _context: any) => {
      return await EquipmentRepo.getEquipmentByID(Number(args.id));
    },

    /**
     * Fetch all archived/hidden Equipment
     * @returns all hidden Equipment
     * @throws GraphQLError if not MENTOR or STAFF or is on hold
     */
    archivedEquipments: async (_parent: any, _args: any, { isStaff }: ApolloContext) =>
      isStaff(async () => {
        return await EquipmentRepo.getEquipmentWhereArchived(true);
      }),

    /**
     * Fetch specific archived/hidden Equipment
     * @argument id ID of equipment
     * @returns Equipment
     * @throws GraphQLError if not MENTOR or STAFF or is on hold
     */
    archivedEquipment: async (_parent: any, args: { id: string }, { isStaff }: ApolloContext) =>
      isStaff(async () => {
        return await EquipmentRepo.getEquipmentByIDWhereArchived(Number(args.id), true);
      }),

    /**
     * Fetch specific Equipment
     * @argument id ID of equipment
     * @returns Equipment
     */
    anyEquipment: async (_parent: any, args: { id: string }, _context: any) => {
      return await EquipmentRepo.getEquipmentByID(Number(args.id));
    },

    /**
     * Fetch specific Equipment based on EITHER an equipment ID or by finding it based on the shlug id
     * @argument readerid the id of the corresponding reader, possibly null
     * @argument id ID of equipment, possibly null
     * @returns Equipment
     */
    correspondingEquipment: async (_parent: any, args: { readerid: number }, _context: any) => {
      const inst = await EquipmentInstanceRepo.getInstanceByAccessControllerID(args.readerid);
      if (!inst) {
        return null;
      }
      return await EquipmentRepo.getEquipmentByID(inst.equipmentID);
    },

    /**
     * Fetch all Equipment
     * @returns all Equipment
     */
    allEquipment: async (_parent: any, _args: any, _context: any) => {
      return await EquipmentRepo.getEquipment();
    },

  },

  Mutation: {
    /**
     * Create a new Equipment
     * @argument equipment Equipment Input
     * @returns new Equipment
     * @throws GraphQLError if not STAFF or is on hold
     */
    addEquipment: async (
      _parent: any,
      args: { equipment: EquipmentInput },
      { isManager }: ApolloContext
    ) =>
      isManager(async (user: CurrentUser) => {
        const room = await RoomRepo.getRoomByID(args.equipment.roomID);
        if (!user.manager.includes(room?.makerspaceID ?? -1) && !user.admin) {
          throw new GraphQLError(`No Privilege for Makerspace ${room?.makerspaceID ?? -1}`);
        }

        for (let i = 0; i < args.equipment.moduleIDs.length; i++) {
          const module = await ModuleRepo.getModuleByID(Number(args.equipment.moduleIDs[i]));
          if (module.archived) {
            throw new GraphQLError(`Cannot assign module ${args.equipment.moduleIDs[i]}`)
          }
        }

        const equipment = await EquipmentRepo.addEquipment(args.equipment);

        await createUnassocaitedAuditLog(
          "{user} created the {equipment} equipment.",
          "admin",
          { id: user.id, label: getUsersFullName(user) },
          { id: equipment.id, label: equipment.name }
        );

        return equipment;
      }),

    /**
     * Modify an existing Equipment
     * @argument id ID of Equipment to modify
     * @argument equipment Equipment Input for new values
     * @returns updated Equipment
     * @throws GraphQLError if not STAFF or MENTOR or is on hold
     */
    updateEquipment: async (
      _: any,
      args: { id: string; equipment: EquipmentInput },
      { isManager }: ApolloContext) =>
      isManager(async (user: CurrentUser) => {
        const room = await RoomRepo.getRoomByID(args.equipment.roomID);
        if (!user.manager.includes(room?.makerspaceID ?? -1) && !user.admin) {
          throw new GraphQLError(`Insufficent Privilege for Makerspace ${room?.makerspaceID}`)
        }

        for (let i = 0; i < args.equipment.moduleIDs.length; i++) {
          const module = await ModuleRepo.getModuleByID(Number(args.equipment.moduleIDs[i]));
          if (module.archived) {
            throw new GraphQLError(`Cannot assign module ${args.equipment.moduleIDs[i]}`)
          }
        }

        return await EquipmentRepo.updateEquipment(Number(args.id), args.equipment);
      }),

    /**
     * Set the markdown/image/question form shown on an equipment's reservation page
     * @argument blocks JSON list of ReservationBlocks
     * @throws GraphQLError if not a manager of the equipment's makerspace
     */
    setEquipmentReservationForm: async (
      _: any,
      args: { id: string; blocks: string; leadDays?: number; autoApprove?: boolean },
      { isManager }: ApolloContext) =>
      isManager(async (user: CurrentUser) => {
        const equipment = await EquipmentRepo.getEquipmentByID(Number(args.id));
        const room = await RoomRepo.getRoomByID(equipment.roomID);
        if (!user.manager.includes(room?.makerspaceID ?? -1) && !user.admin) {
          throw new GraphQLError(`Insufficent Privilege for Makerspace ${room?.makerspaceID}`)
        }

        let blocks;
        try {
          blocks = validateReservationBlocks(JSON.parse(args.blocks));
        } catch (e) {
          throw new GraphQLError((e as Error).message);
        }
        if (args.leadDays !== undefined && args.leadDays !== null && (!Number.isInteger(args.leadDays) || args.leadDays < 0 || args.leadDays > 365)) {
          throw new GraphQLError("Lead time must be a whole number of days between 0 and 365");
        }
        return await EquipmentRepo.setReservationForm(Number(args.id), JSON.stringify(blocks), args.leadDays ?? undefined, args.autoApprove ?? undefined);
      }),

    /**
     * Set an Equipment as archived/hidden
     * @argument id ID of Equipment to modify
     * @returns updated Equipment
     * @throws GraphQLError if not STAFF or MENTOR or is on hold
     */
    archiveEquipment: async (_: any, args: { id: number },
      { isManager }: ApolloContext) =>
      isManager(async (_user: CurrentUser) => {
        return await EquipmentRepo.setEquipmentArchived(args.id, true);
      }),

    /**
     * Set an Equipment as published
     * @argument id ID of Equipment to modify
     * @returns updated Equipment
     * @throws GraphQLError if not STAFF or MENTOR or is on hold
     */
    publishEquipment: async (_: any, args: { id: number },
      { isManager }: ApolloContext) =>
      isManager(async (_user: CurrentUser) => {
        return await EquipmentRepo.setEquipmentArchived(args.id, false);
      }),
  },
};

export default EquipmentResolvers;
