import assert from "node:assert/strict";
import { test } from "node:test";
import { clampOffset, getCropGeometry } from "./cropMath.js";

test("cover zoom fills the frame without empty area", () => {
  const g = getCropGeometry(800, 400, 300, 300, { zoom: 1, offsetX: 0, offsetY: 0 });
  assert.equal(g.scale, 0.75);
  assert.equal(g.hasEmptyArea, false);
  assert.equal(g.sourcePixelsAcross, 400);
});

test("zooming out or panning past the image reports empty area", () => {
  assert.equal(getCropGeometry(800, 400, 300, 300, { zoom: 0.5, offsetX: 0, offsetY: 0 }).hasEmptyArea, true);
  assert.equal(getCropGeometry(800, 400, 300, 300, { zoom: 1, offsetX: 0, offsetY: 50 }).hasEmptyArea, true);
});

test("clampOffset keeps part of the image visible", () => {
  const c = clampOffset(800, 400, 300, 300, { zoom: 1, offsetX: 99999, offsetY: -99999 });
  assert.equal(c.offsetX, (600 + 300) / 2 - 20);
  assert.equal(c.offsetY, -((300 + 300) / 2 - 20));
});
