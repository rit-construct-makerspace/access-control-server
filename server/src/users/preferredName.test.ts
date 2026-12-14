import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_PREFERRED_NAME_LENGTH, displayFirstName, normalizePreferredName } from "./preferredName.js";

test("normalizePreferredName trims and treats blank as none", () => {
  assert.deepEqual(normalizePreferredName("  Sam  "), { ok: true, value: "Sam" });
  assert.deepEqual(normalizePreferredName("   "), { ok: true, value: null });
  assert.deepEqual(normalizePreferredName(null), { ok: true, value: null });
});

test("normalizePreferredName rejects over-long names", () => {
  assert.equal(normalizePreferredName("a".repeat(MAX_PREFERRED_NAME_LENGTH)).ok, true);
  assert.equal(normalizePreferredName("a".repeat(MAX_PREFERRED_NAME_LENGTH + 1)).ok, false);
});

test("displayFirstName prefers the preferred name and falls back to the SSO first name", () => {
  assert.equal(displayFirstName({ firstName: "Samuel", preferredName: "Sam" }), "Sam");
  assert.equal(displayFirstName({ firstName: "Samuel", preferredName: null }), "Samuel");
  assert.equal(displayFirstName({ firstName: "Samuel", preferredName: "  " }), "Samuel");
  assert.equal(displayFirstName({ firstName: "Samuel" }), "Samuel");
});
