import type { Knex } from "knex";

// Unclaimed users are created by staff (or a bulk credit) before the person has ever logged in.
// They are claimed, and `claimed` flipped to true, on first login with a matching email
export async function up(knex: Knex): Promise<void> {
  if (await knex.schema.hasColumn("Users", "claimed")) {
    return;
  }

  await knex.schema.alterTable("Users", (t) => {
    t.boolean("claimed").notNullable().defaultTo(true);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable("Users", (t) => {
    t.dropColumn("claimed");
  });
}
