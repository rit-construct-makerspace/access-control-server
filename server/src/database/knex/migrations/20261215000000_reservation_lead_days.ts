import type { Knex } from "knex";

// Minimum number of days in advance a (non-manager) reservation must be made, per equipment
export async function up(knex: Knex): Promise<void> {
  if (!(await knex.schema.hasColumn("Equipment", "reservationLeadDays"))) {
    await knex.schema.alterTable("Equipment", (t) => {
      t.integer("reservationLeadDays").notNullable().defaultTo(3);
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  if (await knex.schema.hasColumn("Equipment", "reservationLeadDays")) {
    await knex.schema.alterTable("Equipment", (t) => {
      t.dropColumn("reservationLeadDays");
    });
  }
}
