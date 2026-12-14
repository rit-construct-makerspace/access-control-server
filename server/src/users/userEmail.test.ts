import assert from "node:assert/strict";
import { test } from "node:test";
import { getUserEmail, normalizeOrganizationEmail } from "./userEmail.js";

test("getUserEmail lowercases for external services", () => {
  assert.equal(getUserEmail({ email: "Contact@Example.COM", username: "x" }), "contact@example.com");
});

test("normalizeOrganizationEmail requires an @ with text on both sides", () => {
  assert.equal(normalizeOrganizationEmail("  contact@example.com "), "contact@example.com");
  assert.equal(normalizeOrganizationEmail("contact"), null);
  assert.equal(normalizeOrganizationEmail("@example.com"), null);
  assert.equal(normalizeOrganizationEmail("contact@"), null);
  assert.equal(normalizeOrganizationEmail(""), null);
});

test("getUserEmail prefers the stored email", () => {
  assert.equal(getUserEmail({ email: "sam@example.org", username: "sam1234" }), "sam@example.org");
});

test("getUserEmail falls back to the legacy guess when no email is stored", () => {
  assert.equal(getUserEmail({ email: null, username: "abc1234" }), "abc1234@rit.edu");
  assert.equal(getUserEmail({ email: "  ", username: "abc1234" }), "abc1234@rit.edu");
  assert.equal(getUserEmail({ username: "sam@example.org" }), "sam@example.org");
});
