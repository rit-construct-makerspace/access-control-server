/**
 * checklistResolver.ts
 * GraphQL Endpoint Implementations for opening / closing checklists
 */

import { GraphQLError } from "graphql";
import { ApolloContext } from "../../context.js";
import {
  ChecklistRunRow, ChecklistRunTaskRow, ChecklistTemplateRow,
} from "../../database/knex/tables.js";
import * as ChecklistRepo from "../../database/repositories/Checklists/ChecklistRepository.js";
import * as UserRepo from "../../database/repositories/Users/UserRepository.js";

const asISO = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString() : null);

const ChecklistResolver = {
  ChecklistTemplate: {
    tasks: async (parent: ChecklistTemplateRow) => ChecklistRepo.getChecklistTemplateTasks(parent.id),
  },

  ChecklistRun: {
    availableAt: (parent: ChecklistRunRow) => asISO(parent.availableAt),
    dueAt: (parent: ChecklistRunRow) => asISO(parent.dueAt),
    completedAt: (parent: ChecklistRunRow) => asISO(parent.completedAt),
    completedBy: async (parent: ChecklistRunRow) =>
      parent.completedByUserID ? UserRepo.getUserByIDOrUndefined(parent.completedByUserID) : null,
    tasks: async (parent: ChecklistRunRow) => ChecklistRepo.getChecklistRunTasks(parent.id),
  },

  ChecklistRunTask: {
    completedAt: (parent: ChecklistRunTaskRow) => asISO(parent.completedAt),
    completedBy: async (parent: ChecklistRunTaskRow) =>
      parent.completedByUserID ? UserRepo.getUserByIDOrUndefined(parent.completedByUserID) : null,
  },

  Query: {
    checklistTemplates: async (_parent: any, args: { makerspaceID: number }, { isManagerFor }: ApolloContext) =>
      isManagerFor(args.makerspaceID, async () => ChecklistRepo.getChecklistTemplates(args.makerspaceID)),

    openChecklistRuns: async (_parent: any, _args: any, { isStaff }: ApolloContext) =>
      isStaff(async (user) => ChecklistRepo.getOpenChecklistRuns(
        user.admin ? null : [...new Set([...user.staff, ...user.manager])]
      )),

    checklistRunHistory: async (
      _parent: any,
      args: { makerspaceID: number; page: number; pageSize: number },
      { isManagerFor }: ApolloContext
    ) => isManagerFor(args.makerspaceID, async () => (
      ChecklistRepo.getChecklistRunHistory(args.makerspaceID, Math.max(0, args.page), Math.min(Math.max(1, args.pageSize), 100))
    )),
  },

  Mutation: {
    saveChecklistTemplate: async (
      _parent: any,
      args: { makerspaceID: number; id?: number; input: ChecklistRepo.ChecklistTemplateInput },
      { isManagerFor }: ApolloContext
    ) => isManagerFor(args.makerspaceID, async () => {
      const row = await ChecklistRepo.saveChecklistTemplate(args.makerspaceID, args.id ?? undefined, args.input);
      // Show a newly created / edited checklist right away if it is already inside its window
      await ChecklistRepo.generateDueChecklistRuns();
      return row;
    }),

    deleteChecklistTemplate: async (
      _parent: any,
      args: { makerspaceID: number; id: number },
      { isManagerFor }: ApolloContext
    ) => isManagerFor(args.makerspaceID, async () => ChecklistRepo.deleteChecklistTemplate(args.id, args.makerspaceID)),

    setChecklistTaskCompleted: async (
      _parent: any,
      args: { taskID: number; completed: boolean },
      { isStaffFor }: ApolloContext
    ) => {
      const makerspaceID = await ChecklistRepo.getMakerspaceIDForRunTask(args.taskID);
      if (makerspaceID === undefined) throw new GraphQLError("Checklist task not found");
      return isStaffFor(makerspaceID, async (user: { id: number }) =>
        ChecklistRepo.setChecklistRunTaskCompleted(args.taskID, args.completed, user.id));
    },
  },
};

export default ChecklistResolver;
