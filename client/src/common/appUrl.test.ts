import assert from "node:assert/strict";
import { test } from "node:test";
import { buildAppUrl } from "./appUrl.js";

test("includes the router base path", () => {
  assert.equal(buildAppUrl("https://demo.makeacs.com", "/app/", "/display/onshift/1"), "https://demo.makeacs.com/app/display/onshift/1");
});

test("normalizes slashes on all parts", () => {
  assert.equal(buildAppUrl("https://demo.makeacs.com/", "app", "display/events"), "https://demo.makeacs.com/app/display/events");
});

test("works without a base path", () => {
  assert.equal(buildAppUrl("https://x.edu", "/", "/display/events"), "https://x.edu/display/events");
  assert.equal(buildAppUrl("https://x.edu", "", "/display/events"), "https://x.edu/display/events");
});
