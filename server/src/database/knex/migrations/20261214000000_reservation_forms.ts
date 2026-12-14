import type { Knex } from "knex";

// reservationForm / answers hold JSON text: the manager-edited blocks for an equipment and a user's answers to them
export async function up(knex: Knex): Promise<void> {
  if (!(await knex.schema.hasColumn("Equipment", "reservationForm"))) {
    await knex.schema.alterTable("Equipment", (t) => {
      t.text("reservationForm").notNullable().defaultTo("[]");
    });
  }
  if (!(await knex.schema.hasColumn("Reservations", "answers"))) {
    await knex.schema.alterTable("Reservations", (t) => {
      t.text("answers").notNullable().defaultTo("[]");
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  if (await knex.schema.hasColumn("Equipment", "reservationForm")) {
    await knex.schema.alterTable("Equipment", (t) => {
      t.dropColumn("reservationForm");
    });
  }
  if (await knex.schema.hasColumn("Reservations", "answers")) {
    await knex.schema.alterTable("Reservations", (t) => {
      t.dropColumn("answers");
    });
  }
}
