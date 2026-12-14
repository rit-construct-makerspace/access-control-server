import type { Knex } from "knex";

// Unclaimed accounts have no username until they log in, so the column must allow null.
// Dropping NOT NULL is a no-op if it is already nullable.
export async function up(knex: Knex): Promise<void> {
  await knex.raw('ALTER TABLE "Users" ALTER COLUMN "username" DROP NOT NULL');
}

export async function down(): Promise<void> {
  // Left nullable: restoring NOT NULL would fail once unclaimed accounts exist
}
