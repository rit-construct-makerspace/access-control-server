/**
 * One-time import of files from the legacy S3/CloudFront "user-uploads" folder into the database.
 *
 * 1. Download the folder:  aws s3 sync s3://make-static/user-uploads ./user-uploads
 * 2. Run (from the repo root, with DB env vars set):  npx tsx server/scripts/importLegacyUploads.ts ./user-uploads
 *
 * Each file keeps its name as its id, so existing imageUrl values keep working. Re-running is safe.
 * Files that aren't a supported image/PDF are skipped.
 * Training image embeds saved before this change store a full CDN url, so those must be updated separately.
 */
import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";

dotenv.config({ path: path.join(import.meta.dirname, "..", ".env") });

const { knex } = await import("../src/database/knex/index.js");
const { detectContentType, FILE_ID_PATTERN, storeFile } = await import("../src/database/repositories/Files/FileRepository.js");

const dir = process.argv[2];
if (!dir) {
  console.error("Usage: npx tsx server/scripts/importLegacyUploads.ts <directory>");
  process.exit(1);
}

let imported = 0;
let skipped = 0;
for (const name of fs.readdirSync(dir)) {
  const full = path.join(dir, name);
  if (!fs.statSync(full).isFile() || !FILE_ID_PATTERN.test(name)) {
    skipped++;
    continue;
  }
  if (await knex("UploadedFiles").where({ id: name }).first("id")) {
    skipped++;
    continue;
  }
  const data = fs.readFileSync(full);
  const contentType = detectContentType(data);
  if (!contentType) {
    console.warn(`Skipping ${name}: unsupported file type`);
    skipped++;
    continue;
  }
  await storeFile(data, contentType, name);
  imported++;
}

console.log(`Imported ${imported} files, skipped ${skipped}`);
await knex.destroy();
