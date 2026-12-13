import type { Knex } from "knex";


export async function up(knex: Knex): Promise<void> {
  if (!(await knex.schema.hasTable("ToolItemTypes"))) return;
  if (await knex.schema.hasColumn("ToolItemTypes", "equipmentID")) return;

  await knex.schema.alterTable("ToolItemTypes", (t) => {
    t.integer("equipmentID").nullable().references("id").inTable("Equipment").onUpdate("CASCADE").onDelete("SET NULL");
  });
}


export async function down(knex: Knex): Promise<void> {
  if (!(await knex.schema.hasColumn("ToolItemTypes", "equipmentID"))) return;

  await knex.schema.alterTable("ToolItemTypes", (t) => {
    t.dropColumn("equipmentID");
  });
}
