import assert from "node:assert/strict";
import { test } from "node:test";
import { openSegmentsAhead, selectCurrent, selectUpcoming } from "./shiftDisplayLogic.js";

const at = (hhmm: string) => new Date(`2026-01-05T${hhmm}:00Z`);
const HOUR = 60 * 60 * 1000;
const a = (userID: number, start: string, end: string, status = "accepted") => ({ userID, start: at(start), end: at(end), status });

test("selectCurrent covers start inclusive, end exclusive", () => {
  const list = [a(1, "10:00", "12:00"), a(2, "12:00", "14:00")];
  assert.deepEqual(selectCurrent(list, at("12:00")).map((x) => x.userID), [2]);
  assert.deepEqual(selectCurrent(list, at("10:00")).map((x) => x.userID), [1]);
});

test("selectCurrent includes pending assignments (regression: public page showed nobody on shift)", () => {
  const list = [a(1, "10:00", "12:00", "pending"), a(2, "10:00", "12:00")];
  assert.deepEqual(selectCurrent(list, at("11:00")).map((x) => x.userID), [1, 2]);
});

test("selectUpcoming only includes starts within the window", () => {
  const list = [a(1, "10:30", "12:00"), a(2, "11:00", "12:00"), a(3, "11:01", "12:00")];
  assert.deepEqual(selectUpcoming(list, at("10:00"), HOUR).map((x) => x.userID), [1, 2]);
});

test("selectUpcoming excludes people continuing from their current assignment", () => {
  const list = [a(1, "09:00", "10:30"), a(1, "10:30", "11:00"), a(2, "10:30", "11:00")];
  assert.deepEqual(selectUpcoming(list, at("10:00"), HOUR).map((x) => x.userID), [2]);
});

test("openSegmentsAhead clips to now and drops gaps beyond the horizon", () => {
  const shift = { start: at("09:00"), end: at("13:00"), assignments: [{ start: at("10:00"), end: at("11:00") }] };
  const now = at("09:30");
  const segs = openSegmentsAhead(shift, now, new Date(now.getTime() + HOUR));
  assert.equal(segs.length, 1);
  assert.equal(segs[0].start.getTime(), now.getTime());
  assert.equal(segs[0].end.getTime(), at("10:00").getTime());
});

test("openSegmentsAhead ignores shifts that start after the horizon or already ended", () => {
  const now = at("09:00");
  const horizon = new Date(now.getTime() + HOUR);
  assert.deepEqual(openSegmentsAhead({ start: at("10:30"), end: at("12:00"), assignments: [] }, now, horizon), []);
  assert.deepEqual(openSegmentsAhead({ start: at("07:00"), end: at("08:00"), assignments: [] }, now, horizon), []);
});
