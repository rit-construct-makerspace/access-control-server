import type { Knex } from "knex";

// Single row table (id = 1) holding admin overrides of the SITE_* environment defaults
export async function up(knex: Knex): Promise<void> {
  if (await knex.schema.hasTable("SiteBranding")) {
    return;
  }

  await knex.schema.createTable("SiteBranding", (t) => {
    t.integer("id").primary();
    t.jsonb("overrides").notNullable().defaultTo({});
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("SiteBranding");
}
