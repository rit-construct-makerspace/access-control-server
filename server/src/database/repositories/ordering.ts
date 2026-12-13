/**
 * Helpers for explicitly ordering rows with a "sortOrder" column
 */

import { knex } from "../knex/index.js";
import { computeNewOrder } from "./orderingLogic.js";

type OrderedTable = "Makerspaces" | "Rooms" | "Equipment" | "Announcements";

/**
 * Persist an order for rows of a table
 * @param table table with a sortOrder column
 * @param currentIDs IDs of every row in the scope, in their current order
 * @param requestedIDs IDs in the order they should now appear
 */
export async function applyOrder(table: OrderedTable, currentIDs: number[], requestedIDs: number[]): Promise<void> {
  const newOrder = computeNewOrder(currentIDs, requestedIDs);
  await knex.transaction(async (trx) => {
    for (let i = 0; i < newOrder.length; i++) {
      await trx(table).where({ id: newOrder[i] }).update({ sortOrder: i + 1 });
    }
  });
}

/**
 * The sortOrder to give a newly created row so it appears last
 */
export async function nextSortOrder(table: OrderedTable, where: Record<string, unknown> = {}): Promise<number> {
  const result = await knex(table).where(where).max("sortOrder as max").first();
  return Number(result?.max ?? 0) + 1;
}
