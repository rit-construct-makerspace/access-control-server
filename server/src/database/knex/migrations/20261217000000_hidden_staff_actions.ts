import type { Knex } from "knex";

// Comma separated staff action keys hidden from the staff bar of a makerspace
export async function up(knex: Knex): Promise<void> {
  if (!(await knex.schema.hasColumn("Makerspaces", "hiddenStaffActions"))) {
    await knex.schema.alterTable("Makerspaces", (t) => {
      t.text("hiddenStaffActions").notNullable().defaultTo("");
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  if (await knex.schema.hasColumn("Makerspaces", "hiddenStaffActions")) {
    await knex.schema.alterTable("Makerspaces", (t) => {
      t.dropColumn("hiddenStaffActions");
    });
  }
}
