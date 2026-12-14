import type { Knex } from "knex";

/**
 * Staff scheduling.
 * - Shifts are time blocks (one "position" each), optionally restricted to a tag and optionally part of a repeating series.
 * - ShiftAssignments are the staff covering portions of a shift. Any part of a shift not covered by an assignment is claimable.
 */
export async function up(knex: Knex): Promise<void> {
  if (!(await knex.schema.hasTable("ShiftTags"))) {
    await knex.schema.createTable("ShiftTags", (t) => {
      t.increments("id").primary();
      t.integer("makerspaceID").notNullable().references("id").inTable("Makerspaces").onDelete("CASCADE");
      t.string("name").notNullable();
      t.unique(["makerspaceID", "name"]);
    });
  }

  if (!(await knex.schema.hasTable("UserShiftTags"))) {
    await knex.schema.createTable("UserShiftTags", (t) => {
      t.integer("userID").notNullable().references("id").inTable("Users").onDelete("CASCADE");
      t.integer("tagID").notNullable().references("id").inTable("ShiftTags").onDelete("CASCADE");
      t.primary(["userID", "tagID"]);
    });
  }

  if (!(await knex.schema.hasTable("ShiftSeries"))) {
    await knex.schema.createTable("ShiftSeries", (t) => {
      t.increments("id").primary();
      t.integer("makerspaceID").notNullable().references("id").inTable("Makerspaces").onDelete("CASCADE");
      t.string("repeat").notNullable();
      t.timestamp("repeatUntil", { useTz: true }).notNullable();
      t.timestamp("createdAt", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    });
  }

  if (!(await knex.schema.hasTable("Shifts"))) {
    await knex.schema.createTable("Shifts", (t) => {
      t.increments("id").primary();
      t.integer("makerspaceID").notNullable().references("id").inTable("Makerspaces").onDelete("CASCADE");
      t.integer("seriesID").nullable().references("id").inTable("ShiftSeries").onDelete("SET NULL");
      t.string("title").notNullable().defaultTo("");
      t.text("notes").notNullable().defaultTo("");
      t.timestamp("startTime", { useTz: true }).notNullable();
      t.timestamp("endTime", { useTz: true }).notNullable();
      t.integer("requiredTagID").nullable().references("id").inTable("ShiftTags").onDelete("SET NULL");
      t.index(["makerspaceID", "startTime"]);
    });
  }

  if (!(await knex.schema.hasTable("ShiftAssignments"))) {
    await knex.schema.createTable("ShiftAssignments", (t) => {
      t.increments("id").primary();
      t.integer("shiftID").notNullable().references("id").inTable("Shifts").onDelete("CASCADE");
      t.integer("userID").notNullable().references("id").inTable("Users").onDelete("CASCADE");
      t.timestamp("startTime", { useTz: true }).notNullable();
      t.timestamp("endTime", { useTz: true }).notNullable();
      // pending = assigned by a manager and awaiting the staff member's response; accepted = confirmed (or self-claimed)
      t.string("status").notNullable().defaultTo("pending");
      t.index(["shiftID"]);
      t.index(["userID", "startTime"]);
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("ShiftAssignments");
  await knex.schema.dropTableIfExists("Shifts");
  await knex.schema.dropTableIfExists("ShiftSeries");
  await knex.schema.dropTableIfExists("UserShiftTags");
  await knex.schema.dropTableIfExists("ShiftTags");
}
