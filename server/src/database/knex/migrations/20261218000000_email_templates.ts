import type { Knex } from "knex";

// Admin edited email templates, one row per template key. Missing rows use the built in defaults
export async function up(knex: Knex): Promise<void> {
  if (await knex.schema.hasTable("EmailTemplates")) {
    return;
  }

  await knex.schema.createTable("EmailTemplates", (t) => {
    t.string("key").primary();
    t.text("subject").notNullable();
    t.text("body").notNullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("EmailTemplates");
}
