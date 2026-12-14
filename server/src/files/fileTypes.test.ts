import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_PROFILE_PICTURE_BYTES, validateProfilePicture } from "./fileTypes.js";

const png = (extra = 0) => Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(16 + extra),
]);

test("accepts a PNG", () => {
  const r = validateProfilePicture(png());
  assert.equal(r.ok, true);
});

test("rejects empty uploads", () => {
  const r = validateProfilePicture(Buffer.alloc(0));
  assert.deepEqual([r.ok, !r.ok && r.status], [false, 400]);
});

test("rejects non-image files", () => {
  const r = validateProfilePicture(Buffer.from("%PDF-1.7 some pdf bytes"));
  assert.deepEqual([r.ok, !r.ok && r.status], [false, 415]);
});

test("rejects oversize images", () => {
  const r = validateProfilePicture(png(MAX_PROFILE_PICTURE_BYTES));
  assert.deepEqual([r.ok, !r.ok && r.status], [false, 413]);
});
