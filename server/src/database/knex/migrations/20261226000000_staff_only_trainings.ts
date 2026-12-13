import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  if (await knex.schema.hasColumn("TrainingModule", "staffOnly")) return;
  await knex.schema.alterTable("TrainingModule", (t) => {
    t.boolean("staffOnly").notNullable().defaultTo(false);
  });
}

export async function down(knex: Knex): Promise<void> {
  if (!(await knex.schema.hasColumn("TrainingModule", "staffOnly"))) return;
  await knex.schema.alterTable("TrainingModule", (t) => t.dropColumn("staffOnly"));
}
