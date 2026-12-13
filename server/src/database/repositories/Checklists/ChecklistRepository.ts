/**
 * ChecklistRepository.ts
 * DB operations for opening / closing checklist templates, generated runs and their tasks
 */

import { GraphQLError } from "graphql";
import { knex } from "../../knex/index.js";
import {
  ChecklistRunRow, ChecklistRunStatus, ChecklistRunTaskRow, ChecklistTemplateRow, ChecklistTemplateTaskRow, ChecklistTrigger,
} from "../../knex/tables.js";
import { getMakerspaceHoursOnDay } from "../Makerspaces/MakerspaceHoursRepository.js";
import {
  checklistAvailableMinutes, checklistDueMinutes, getLocalTime, isScheduledOn, localToDate,
} from "../../../checklists/checklistSchedule.js";

// pg returns DATE columns as JS Dates; the app works with YYYY-MM-DD strings
const TEMPLATE_COLUMNS = [
  "id", "makerspaceID", "name", "trigger", "everyDays", "active", "createdAt",
  knex.raw(`to_char("startDate", 'YYYY-MM-DD') as "startDate"`),
] as const;
const RUN_COLUMNS = [
  "id", "templateID", "makerspaceID", "name", "trigger", "availableAt", "dueAt", "status", "completedAt",
  "completedByUserID", "taskCount", "completedTaskCount",
  knex.raw(`to_char("scheduledFor", 'YYYY-MM-DD') as "scheduledFor"`),
] as const;

export interface ChecklistTemplateInput {
  name: string;
  trigger: ChecklistTrigger;
  everyDays: number;
  startDate?: string | null;
  active: boolean;
  tasks: { id?: number | null; description: string }[];
}

/* Templates */

export async function getChecklistTemplates(makerspaceID: number): Promise<ChecklistTemplateRow[]> {
  return knex("ChecklistTemplates").select(...TEMPLATE_COLUMNS).where({ makerspaceID }).orderBy("id", "asc");
}

export async function getChecklistTemplateByID(id: number): Promise<ChecklistTemplateRow | undefined> {
  return knex("ChecklistTemplates").select(...TEMPLATE_COLUMNS).where({ id }).first();
}

export async function getChecklistTemplateTasks(templateID: number): Promise<ChecklistTemplateTaskRow[]> {
  return knex("ChecklistTemplateTasks").where({ templateID, archived: false }).orderBy("position", "asc").orderBy("id", "asc");
}

/** Creates (id undefined) or updates a template, keeping task ids stable so completion history stays attached */
export async function saveChecklistTemplate(
  makerspaceID: number,
  id: number | undefined,
  input: ChecklistTemplateInput
): Promise<ChecklistTemplateRow> {
  const name = input.name.trim();
  if (name === "") throw new GraphQLError("A checklist needs a name");
  if (!Number.isInteger(input.everyDays) || input.everyDays < 1) {
    throw new GraphQLError("A checklist must repeat every 1 or more days");
  }
  const tasks = input.tasks
    .map((t) => ({ id: t.id ?? undefined, description: t.description.trim() }))
    .filter((t) => t.description !== "");

  const startDate = input.startDate && input.startDate.trim() !== "" ? input.startDate : getLocalTime(new Date()).date;

  const savedID = await knex.transaction(async (trx) => {
    let templateID = id;
    const values = { name, trigger: input.trigger, everyDays: input.everyDays, startDate, active: input.active };
    if (templateID === undefined) {
      const [row] = await trx("ChecklistTemplates").insert({ makerspaceID, ...values }, "id");
      templateID = row.id;
    } else {
      const updated = await trx("ChecklistTemplates").where({ id: templateID, makerspaceID }).update(values);
      if (updated === 0) throw new GraphQLError("Checklist not found");
    }

    const existing = await trx("ChecklistTemplateTasks").where({ templateID, archived: false });
    const keepIDs = new Set(tasks.filter((t) => t.id !== undefined).map((t) => t.id));
    const removed = existing.filter((t) => !keepIDs.has(t.id)).map((t) => t.id);
    if (removed.length > 0) {
      await trx("ChecklistTemplateTasks").whereIn("id", removed).update({ archived: true });
    }

    for (let position = 0; position < tasks.length; position++) {
      const task = tasks[position];
      if (task.id !== undefined && existing.some((e) => e.id === task.id)) {
        await trx("ChecklistTemplateTasks").where({ id: task.id }).update({ description: task.description, position });
      } else {
        await trx("ChecklistTemplateTasks").insert({ templateID, description: task.description, position });
      }
    }
    return templateID as number;
  });

  return (await getChecklistTemplateByID(savedID)) as ChecklistTemplateRow;
}

export async function deleteChecklistTemplate(id: number, makerspaceID: number): Promise<boolean> {
  await knex("ChecklistTemplates").where({ id, makerspaceID }).delete();
  return true;
}

/* Runs */

export async function getChecklistRunByID(id: number): Promise<ChecklistRunRow | undefined> {
  return knex("ChecklistRuns").select(...RUN_COLUMNS).where({ id }).first();
}

export async function getChecklistRunTasks(runID: number): Promise<ChecklistRunTaskRow[]> {
  return knex("ChecklistRunTasks").where({ runID }).orderBy("position", "asc").orderBy("id", "asc");
}

export async function getOpenChecklistRuns(makerspaceIDs: number[] | null): Promise<ChecklistRunRow[]> {
  if (makerspaceIDs !== null && makerspaceIDs.length === 0) return [];
  let query = knex("ChecklistRuns").select(...RUN_COLUMNS).where({ status: "OPEN" });
  if (makerspaceIDs !== null) query = query.whereIn("makerspaceID", makerspaceIDs);
  return query.orderBy("availableAt", "asc");
}

export async function getChecklistRunHistory(
  makerspaceID: number,
  page: number,
  pageSize: number
): Promise<ChecklistRunRow[]> {
  return knex("ChecklistRuns").select(...RUN_COLUMNS)
    .where({ makerspaceID }).andWhereNot({ status: "OPEN" })
    .orderBy("availableAt", "desc").orderBy("id", "desc")
    .offset(page * pageSize).limit(pageSize);
}

/** Makerspace a run task belongs to, used for permission checks */
export async function getMakerspaceIDForRunTask(taskID: number): Promise<number | undefined> {
  const row = await knex("ChecklistRunTasks as t")
    .join("ChecklistRuns as r", "r.id", "t.runID")
    .where("t.id", taskID).first("r.makerspaceID");
  return row?.makerspaceID;
}

/** Checks or unchecks a task, keeping the run's counters and completion state in sync */
export async function setChecklistRunTaskCompleted(
  taskID: number,
  completed: boolean,
  userID: number
): Promise<ChecklistRunTaskRow> {
  return knex.transaction(async (trx) => {
    const task = await trx("ChecklistRunTasks").where({ id: taskID }).first();
    if (!task) throw new GraphQLError("Checklist task not found");
    const run = await trx("ChecklistRuns").where({ id: task.runID }).forUpdate().first();
    if (!run) throw new GraphQLError("Checklist not found");
    if (run.status !== "OPEN") throw new GraphQLError("This checklist is no longer open");

    await trx("ChecklistRunTasks").where({ id: taskID }).update(
      completed
        ? { completedAt: knex.fn.now(), completedByUserID: userID }
        : { completedAt: null, completedByUserID: null }
    );

    const [{ count }] = await trx("ChecklistRunTasks").where({ runID: run.id }).whereNotNull("completedAt").count({ count: "*" });
    const completedTaskCount = Number(count);
    const allDone = run.taskCount > 0 && completedTaskCount >= run.taskCount;
    await trx("ChecklistRuns").where({ id: run.id }).update({
      completedTaskCount,
      status: allDone ? "COMPLETED" : "OPEN",
      completedAt: allDone ? knex.fn.now() : null,
      completedByUserID: allDone ? userID : null,
    });

    return trx("ChecklistRunTasks").where({ id: taskID }).first();
  });
}

/**
 * Creates today's run for every active template that is scheduled today and whose "appears at" time has arrived.
 * Safe to call repeatedly: a template only gets one run per day (unique templateID + scheduledFor).
 * Unfinished runs of a template are marked EXPIRED when its next run appears.
 */
export async function generateDueChecklistRuns(now: Date = new Date()): Promise<ChecklistRunRow[]> {
  const local = getLocalTime(now);
  const templates = await knex("ChecklistTemplates").select(...TEMPLATE_COLUMNS).where({ active: true });
  const created: ChecklistRunRow[] = [];

  for (const template of templates) {
    if (!isScheduledOn(template.startDate, template.everyDays, local.date)) continue;

    let hours;
    try {
      hours = await getMakerspaceHoursOnDay(now, template.makerspaceID);
    } catch {
      continue; // no hours configured
    }
    const dueMinutes = checklistDueMinutes(template.trigger, hours);
    if (dueMinutes === null || local.minutes < checklistAvailableMinutes(dueMinutes)) continue;

    const tasks = await getChecklistTemplateTasks(template.id);
    if (tasks.length === 0) continue;

    const runID = await knex.transaction(async (trx) => {
      const [row] = await trx("ChecklistRuns").insert({
        templateID: template.id,
        makerspaceID: template.makerspaceID,
        name: template.name,
        trigger: template.trigger,
        scheduledFor: local.date,
        availableAt: now,
        dueAt: localToDate(local.date, dueMinutes),
        taskCount: tasks.length,
      }).onConflict(["templateID", "scheduledFor"]).ignore().returning("id");
      if (!row) return undefined;

      await trx("ChecklistRuns").where({ templateID: template.id, status: "OPEN" }).andWhereNot({ id: row.id })
        .update({ status: "EXPIRED" as ChecklistRunStatus });
      await trx("ChecklistRunTasks").insert(tasks.map((t) => ({
        runID: row.id, templateTaskID: t.id, description: t.description, position: t.position,
      })));
      return row.id as number;
    });

    if (runID !== undefined) {
      created.push((await getChecklistRunByID(runID)) as ChecklistRunRow);
    }
  }

  return created;
}
