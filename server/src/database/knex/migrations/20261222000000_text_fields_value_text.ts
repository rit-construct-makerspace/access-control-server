import { Knex } from "knex";

// PEM certificates (reader root CA) exceed varchar(255)
export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable("TextFields", (t) => {
    t.text("value").alter();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable("TextFields", (t) => {
    t.string("value").alter();
  });
}
