import type { Knex } from "knex";

/**
 * Opening / closing checklists.
 *
 * Templates (+ their tasks) are what managers edit. A "run" is one generated instance of a template
 * and its run tasks are snapshots of the template tasks. Runs and run tasks keep their own
 * completion timestamps / user IDs, flat and indexed, so they can be queried directly (e.g. Grafana).
 */
export async function up(knex: Knex): Promise<void> {
  if (!(await knex.schema.hasTable("ChecklistTemplates"))) {
    await knex.schema.createTable("ChecklistTemplates", (t) => {
      t.increments("id").primary();
      t.integer("makerspaceID").notNullable().references("id").inTable("Makerspaces")
        .onUpdate("CASCADE").onDelete("CASCADE");
      t.string("name").notNullable();
      t.enu("trigger", ["ON_OPENING", "ON_CLOSING"]).notNullable();
      t.integer("everyDays").notNullable().defaultTo(1);
      t.date("startDate").notNullable().defaultTo(knex.fn.now());
      t.boolean("active").notNullable().defaultTo(true);
      t.timestamp("createdAt").notNullable().defaultTo(knex.fn.now());
      t.index(["makerspaceID", "active"]);
    });
  }

  if (!(await knex.schema.hasTable("ChecklistTemplateTasks"))) {
    await knex.schema.createTable("ChecklistTemplateTasks", (t) => {
      t.increments("id").primary();
      t.integer("templateID").notNullable().references("id").inTable("ChecklistTemplates")
        .onUpdate("CASCADE").onDelete("CASCADE");
      t.string("description").notNullable();
      t.integer("position").notNullable().defaultTo(0);
      // Removed tasks are archived rather than deleted so run history can still reference them
      t.boolean("archived").notNullable().defaultTo(false);
      t.index(["templateID"]);
    });
  }

  if (!(await knex.schema.hasTable("ChecklistRuns"))) {
    await knex.schema.createTable("ChecklistRuns", (t) => {
      t.increments("id").primary();
      // Template may be deleted later; name/trigger/makerspace are denormalized so history survives
      t.integer("templateID").nullable().references("id").inTable("ChecklistTemplates")
        .onUpdate("CASCADE").onDelete("SET NULL");
      t.integer("makerspaceID").notNullable().references("id").inTable("Makerspaces")
        .onUpdate("CASCADE").onDelete("CASCADE");
      t.string("name").notNullable();
      t.enu("trigger", ["ON_OPENING", "ON_CLOSING"]).notNullable();
      t.date("scheduledFor").notNullable();
      t.timestamp("availableAt").notNullable().defaultTo(knex.fn.now());
      t.timestamp("dueAt").nullable();
      t.enu("status", ["OPEN", "COMPLETED", "EXPIRED"]).notNullable().defaultTo("OPEN");
      t.timestamp("completedAt").nullable();
      t.integer("completedByUserID").nullable().references("id").inTable("Users")
        .onUpdate("CASCADE").onDelete("SET NULL");
      t.integer("taskCount").notNullable().defaultTo(0);
      t.integer("completedTaskCount").notNullable().defaultTo(0);
      t.unique(["templateID", "scheduledFor"]);
      t.index(["makerspaceID", "status"]);
      t.index(["completedAt"]);
    });
  }

  if (!(await knex.schema.hasTable("ChecklistRunTasks"))) {
    await knex.schema.createTable("ChecklistRunTasks", (t) => {
      t.increments("id").primary();
      t.integer("runID").notNullable().references("id").inTable("ChecklistRuns")
        .onUpdate("CASCADE").onDelete("CASCADE");
      t.integer("templateTaskID").nullable().references("id").inTable("ChecklistTemplateTasks")
        .onUpdate("CASCADE").onDelete("SET NULL");
      t.string("description").notNullable();
      t.integer("position").notNullable().defaultTo(0);
      t.timestamp("completedAt").nullable();
      t.integer("completedByUserID").nullable().references("id").inTable("Users")
        .onUpdate("CASCADE").onDelete("SET NULL");
      t.index(["runID"]);
      t.index(["completedByUserID"]);
      t.index(["templateTaskID"]);
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("ChecklistRunTasks");
  await knex.schema.dropTableIfExists("ChecklistRuns");
  await knex.schema.dropTableIfExists("ChecklistTemplateTasks");
  await knex.schema.dropTableIfExists("ChecklistTemplates");
}
