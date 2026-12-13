import { test } from "node:test";
import assert from "node:assert/strict";
import { computeNewOrder } from "./orderingLogic.js";

test("requested order is applied", () => {
  assert.deepEqual(computeNewOrder([1, 2, 3], [3, 1, 2]), [3, 1, 2]);
});

test("unlisted items keep their relative order after requested ones", () => {
  assert.deepEqual(computeNewOrder([1, 2, 3, 4], [4, 2]), [4, 2, 1, 3]);
});

test("unknown or duplicate IDs are rejected", () => {
  assert.throws(() => computeNewOrder([1, 2], [3]));
  assert.throws(() => computeNewOrder([1, 2], [1, 1]));
});
