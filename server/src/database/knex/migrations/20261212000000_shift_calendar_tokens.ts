import type { Knex } from "knex";

/** Secret tokens that let a calendar app subscribe to a user's shifts without our normal login. One per user. */
export async function up(knex: Knex): Promise<void> {
  if (!(await knex.schema.hasTable("ShiftCalendarTokens"))) {
    await knex.schema.createTable("ShiftCalendarTokens", (t) => {
      t.integer("userID").primary().references("id").inTable("Users").onDelete("CASCADE");
      t.string("token").notNullable().unique();
      t.timestamp("createdAt", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("ShiftCalendarTokens");
}
