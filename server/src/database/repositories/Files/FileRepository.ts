import { randomUUID } from "node:crypto";
import { knex } from "../../knex/index.js";

export { MAX_UPLOAD_BYTES, detectContentType, isProfilePictureType } from "../../../files/fileTypes.js";

// Ids are UUIDs, or numeric timestamps for files imported from the legacy S3 bucket
export const FILE_ID_PATTERN = /^[A-Za-z0-9-]{1,64}$/;

export async function storeFile(data: Buffer, contentType: string, id: string = randomUUID()): Promise<string> {
  await knex("UploadedFiles").insert({ id, contentType, data });
  return id;
}

export async function getFile(id: string): Promise<{ contentType: string, data: Buffer } | undefined> {
  return await knex("UploadedFiles").where({ id }).first("contentType", "data");
}

/**
 * Deletes files older than a day that are not referenced anywhere. The age cutoff covers files that
 * were just uploaded but not yet saved onto the thing that uses them.
 * Any new place a file id is stored must be added to the NOT EXISTS list below.
 */
export async function deleteUnusedFiles(): Promise<number> {
  const result = await knex.raw(`
    delete from "UploadedFiles" f
    where f."createdAt" < now() - interval '1 day'
      and not exists (select 1 from "Makerspaces" x where x."imageUrl" = f.id)
      and not exists (select 1 from "HomeCards" x where x."imageUrl" = f.id)
      and not exists (select 1 from "Equipment" x where x."imageUrl" = f.id)
      and not exists (select 1 from "InventoryItem" x where x."image" = f.id)
      and not exists (select 1 from "ToolItemTypes" x where x."imageUrl" = f.id)
      and not exists (select 1 from "MaintenanceTickets" x where x."imageUrl" = f.id)
      and not exists (select 1 from "Themes" x where x."logo" = f.id)
      and not exists (select 1 from "Users" x where x."profilePictureID" = f.id)
      and not exists (select 1 from "TrainingModule" x where x."quiz"::text like '%' || f.id || '%')
      and not exists (select 1 from "SiteBranding" x where x."overrides"::text like '%' || f.id || '%')
  `);
  return result.rowCount ?? 0;
}
