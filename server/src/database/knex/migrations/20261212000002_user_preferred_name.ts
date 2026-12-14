import type { Knex } from "knex";

// Optional name a user prefers to be shown by (e.g. on the staff on shift page) instead of their SSO first name.
export async function up(knex: Knex): Promise<void> {
  if (!(await knex.schema.hasColumn("Users", "preferredName"))) {
    await knex.schema.alterTable("Users", (t) => {
      t.string("preferredName").nullable();
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  if (await knex.schema.hasColumn("Users", "preferredName")) {
    await knex.schema.alterTable("Users", (t) => {
      t.dropColumn("preferredName");
    });
  }
}
