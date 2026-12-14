import type { Knex } from "knex";

// Users.ritUsername becomes the generic Users.username, and a real Users.email is added.
// Organizations are identified by their contact email instead of a username (Organizations.username -> email).
// Existing rows are backfilled with the address the app used to assume (username + @rit.edu).
export async function up(knex: Knex): Promise<void> {
  if (await knex.schema.hasColumn("Users", "ritUsername")) {
    await knex.schema.alterTable("Users", (t) => {
      t.renameColumn("ritUsername", "username");
    });
  }
  if (!(await knex.schema.hasColumn("Users", "email"))) {
    await knex.schema.alterTable("Users", (t) => {
      t.string("email").nullable();
    });
  }
  if (await knex.schema.hasColumn("Organizations", "username")) {
    await knex.schema.alterTable("Organizations", (t) => {
      t.renameColumn("username", "email");
    });
  }
  await knex.raw(`UPDATE "Organizations" SET "email" = "email" || '@rit.edu' WHERE "email" NOT LIKE '%@%'`);
  await knex.raw(
    `UPDATE "Users" SET "email" = CASE WHEN "username" LIKE '%@%' THEN "username" ELSE "username" || '@rit.edu' END
     WHERE "email" IS NULL AND "username" IS NOT NULL`
  );
}

export async function down(knex: Knex): Promise<void> {
  if (await knex.schema.hasColumn("Organizations", "email")) {
    await knex.schema.alterTable("Organizations", (t) => {
      t.renameColumn("email", "username");
    });
  }
  if (await knex.schema.hasColumn("Users", "email")) {
    await knex.schema.alterTable("Users", (t) => {
      t.dropColumn("email");
    });
  }
  if (await knex.schema.hasColumn("Users", "username")) {
    await knex.schema.alterTable("Users", (t) => {
      t.renameColumn("username", "ritUsername");
    });
  }
}
