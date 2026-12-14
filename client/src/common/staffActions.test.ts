import assert from "node:assert/strict";
import { test } from "node:test";
import { getHiddenActions, parseHiddenActions, serializeHiddenActions } from "./staffActions.js";

test("parses empty and padded values", () => {
  assert.deepEqual(parseHiddenActions(""), []);
  assert.deepEqual(parseHiddenActions(null), []);
  assert.deepEqual(parseHiddenActions(" tools, inventory ,"), ["tools", "inventory"]);
});

test("serializes only known keys in display order", () => {
  assert.equal(serializeHiddenActions(["tools", "bogus", "trainings"]), "trainings,tools");
});

test("merges global and makerspace lists", () => {
  assert.deepEqual([...getHiddenActions("currency", "tools,currency")].sort(), ["currency", "tools"]);
});
