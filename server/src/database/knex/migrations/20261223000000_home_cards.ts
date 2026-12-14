import type { Knex } from "knex";

// Admin managed cards (news, blog posts, links) shown on the home page and the cards display page
export async function up(knex: Knex): Promise<void> {
  if (await knex.schema.hasTable("HomeCards")) {
    return;
  }

  await knex.schema.createTable("HomeCards", (t) => {
    t.increments("id").primary();
    t.text("title").notNullable();
    t.text("description").notNullable().defaultTo("");
    t.text("imageUrl").nullable();
    t.text("linkUrl").nullable();
    t.text("date").nullable(); // optional YYYY-MM-DD
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("HomeCards");
}
