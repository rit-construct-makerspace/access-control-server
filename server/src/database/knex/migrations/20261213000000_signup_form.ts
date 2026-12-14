import type { Knex } from "knex";

// Single row table (id = 1) holding the admin-edited sign-up form blocks, plus per-user answers
export async function up(knex: Knex): Promise<void> {
  if (!(await knex.schema.hasTable("SignupForm"))) {
    await knex.schema.createTable("SignupForm", (t) => {
      t.integer("id").primary();
      t.jsonb("blocks").notNullable();
    });
  }

  if (!(await knex.schema.hasColumn("Users", "signupAnswers"))) {
    await knex.schema.alterTable("Users", (t) => {
      t.jsonb("signupAnswers").notNullable().defaultTo({});
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("SignupForm");
  if (await knex.schema.hasColumn("Users", "signupAnswers")) {
    await knex.schema.alterTable("Users", (t) => {
      t.dropColumn("signupAnswers");
    });
  }
}
