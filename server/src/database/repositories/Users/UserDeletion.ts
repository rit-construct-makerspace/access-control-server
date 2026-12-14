/**
 * UserDeletion.ts
 * Permanently removes a user and everything that points at them. Meant for test environments only,
 * so a test account can be claimed over and over; callers must gate it behind ALLOW_USER_DELETION.
 */

import type { Knex } from "knex";
import { knex } from "../../knex/index.js";

interface ForeignKey {
  childTable: string;
  childColumn: string;
  childNotNull: boolean;
  parentColumn: string;
}

async function getForeignKeysReferencing(trx: Knex.Transaction, table: string): Promise<ForeignKey[]> {
  const result = await trx.raw(
    `SELECT cl.relname AS "childTable", ca.attname AS "childColumn", ca.attnotnull AS "childNotNull", pa.attname AS "parentColumn"
     FROM pg_constraint con
     JOIN pg_class cl ON cl.oid = con.conrelid
     JOIN pg_class pcl ON pcl.oid = con.confrelid
     JOIN pg_attribute ca ON ca.attrelid = con.conrelid AND ca.attnum = con.conkey[1]
     JOIN pg_attribute pa ON pa.attrelid = con.confrelid AND pa.attnum = con.confkey[1]
     WHERE con.contype = 'f'
       AND array_length(con.conkey, 1) = 1
       AND pcl.relname = ?
       AND pcl.relnamespace = current_schema()::regnamespace`,
    [table]
  );
  return result.rows;
}

/**
 * Delete the rows of `table` where `column` = `value`, first clearing anything that references them:
 * nullable references are set to null, required ones have their rows deleted (recursively).
 */
async function deleteRowsAndDependents(
  trx: Knex.Transaction,
  table: string,
  column: string,
  value: unknown,
  visited: Set<string>
): Promise<void> {
  const key = `${table}.${column}=${String(value)}`;
  if (visited.has(key)) return;
  visited.add(key);

  const rows: Record<string, unknown>[] = await trx(table as any).where(column, value as any);
  if (rows.length === 0) return;

  for (const fk of await getForeignKeysReferencing(trx, table)) {
    for (const row of rows) {
      const referenced = row[fk.parentColumn];
      if (referenced === null || referenced === undefined) continue;
      if (fk.childNotNull) {
        await deleteRowsAndDependents(trx, fk.childTable, fk.childColumn, referenced, visited);
      } else {
        await trx(fk.childTable as any).where(fk.childColumn, referenced as any).update({ [fk.childColumn]: null } as any);
      }
    }
  }

  await trx(table as any).where(column, value as any).del();
}

/** Permanently delete a user, their currency account, and all records tied to them */
export async function deleteUserCompletely(userID: number): Promise<void> {
  await knex.transaction(async (trx) => {
    const user = await trx("Users").where({ id: userID }).first();
    if (!user) return;

    const visited = new Set<string>();
    await deleteRowsAndDependents(trx, "Users", "id", userID, visited);
    if (user.accountID !== null && user.accountID !== undefined) {
      await deleteRowsAndDependents(trx, "CurrencyAccounts", "id", user.accountID, visited);
    }
  });
}
