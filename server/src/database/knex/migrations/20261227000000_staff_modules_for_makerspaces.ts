import type { Knex } from "knex";

// Staff trainings are assigned to a makerspace through their own join table (like ModulesForMakerspaces),
// replacing the short-lived TrainingModule.staffOnly flag.
export async function up(knex: Knex): Promise<void> {
  if (await knex.schema.hasColumn("TrainingModule", "staffOnly")) {
    await knex.schema.alterTable("TrainingModule", (t) => t.dropColumn("staffOnly"));
  }

  if (!(await knex.schema.hasTable("StaffModulesForMakerspaces"))) {
    await knex.schema.createTable("StaffModulesForMakerspaces", (t) => {
      t.integer("makerspaceID").references("id").inTable("Makerspaces").notNullable()
        .onUpdate("CASCADE")
        .onDelete("CASCADE");
      t.integer("moduleID").references("id").inTable("TrainingModule").notNullable()
        .onUpdate("CASCADE")
        .onDelete("CASCADE");
      t.primary(["makerspaceID", "moduleID"]);
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("StaffModulesForMakerspaces");
}
