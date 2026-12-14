import type { Knex } from "knex";

// Per-equipment opt-in to approve conflict-free reservations made during open hours automatically
export async function up(knex: Knex): Promise<void> {
  if (!(await knex.schema.hasColumn("Equipment", "reservationAutoApprove"))) {
    await knex.schema.alterTable("Equipment", (t) => {
      t.boolean("reservationAutoApprove").notNullable().defaultTo(false);
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  if (await knex.schema.hasColumn("Equipment", "reservationAutoApprove")) {
    await knex.schema.alterTable("Equipment", (t) => {
      t.dropColumn("reservationAutoApprove");
    });
  }
}
