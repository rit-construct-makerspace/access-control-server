import type { Knex } from "knex";

// User uploaded images/PDFs. Kept in their own table so list queries on other tables never pull file contents.
export async function up(knex: Knex): Promise<void> {
  if (await knex.schema.hasTable("UploadedFiles")) {
    return;
  }

  await knex.schema.createTable("UploadedFiles", (t) => {
    t.string("id").primary();
    t.string("contentType").notNullable();
    t.specificType("data", "bytea").notNullable();
    t.timestamp("createdAt").notNullable().defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("UploadedFiles");
}
