import type { Knex } from "knex";

// Optional profile picture for a user. Holds an UploadedFiles id; users without one fall back to their initials.
export async function up(knex: Knex): Promise<void> {
  if (!(await knex.schema.hasColumn("Users", "profilePictureID"))) {
    await knex.schema.alterTable("Users", (t) => {
      t.string("profilePictureID").nullable();
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  if (await knex.schema.hasColumn("Users", "profilePictureID")) {
    await knex.schema.alterTable("Users", (t) => {
      t.dropColumn("profilePictureID");
    });
  }
}
