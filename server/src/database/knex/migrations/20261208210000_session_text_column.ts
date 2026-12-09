import type { Knex } from "knex";

// Session JSON can exceed 255 characters (e.g. Google OAuth state + redirect), so use text
export async function up(knex: Knex): Promise<void> {
  await knex.raw('ALTER TABLE "ExpressSessions" ALTER COLUMN "session" TYPE text');
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw('ALTER TABLE "ExpressSessions" ALTER COLUMN "session" TYPE character varying(255)');
}
