import type { Knex } from "knex";

// Explicit, admin controlled ordering. Existing rows keep the order they were previously displayed in.
const TABLES: { table: string; order: string }[] = [
  { table: "Makerspaces", order: `"id" ASC` },
  { table: "Rooms", order: `"id" ASC` },
  { table: "Equipment", order: `LOWER("name") ASC, "id" ASC` },
  { table: "Announcements", order: `"id" DESC` },
];

export async function up(knex: Knex): Promise<void> {
  for (const { table, order } of TABLES) {
    if (await knex.schema.hasColumn(table, "sortOrder")) continue;
    await knex.schema.alterTable(table, (t) => {
      t.integer("sortOrder").notNullable().defaultTo(0);
    });
    await knex.raw(
      `UPDATE "${table}" SET "sortOrder" = ranked.rn
       FROM (SELECT "id", ROW_NUMBER() OVER (ORDER BY ${order}) AS rn FROM "${table}") AS ranked
       WHERE "${table}"."id" = ranked."id"`
    );
  }
}

export async function down(knex: Knex): Promise<void> {
  for (const { table } of TABLES) {
    if (await knex.schema.hasColumn(table, "sortOrder")) {
      await knex.schema.alterTable(table, (t) => t.dropColumn("sortOrder"));
    }
  }
}
