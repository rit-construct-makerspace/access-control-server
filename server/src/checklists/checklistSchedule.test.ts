import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checklistAvailableMinutes, checklistDueMinutes, getLocalTime, isScheduledOn, localToDate } from "./checklistSchedule.js";

describe("checklistSchedule", () => {
  it("schedules every N days from the start date", () => {
    assert.equal(isScheduledOn("2026-03-01", 1, "2026-03-05"), true);
    assert.equal(isScheduledOn("2026-03-01", 3, "2026-03-04"), true);
    assert.equal(isScheduledOn("2026-03-01", 3, "2026-03-05"), false);
    assert.equal(isScheduledOn("2026-03-10", 1, "2026-03-09"), false);
  });

  it("appears an hour before opening or closing", () => {
    const hours = { open: "10:00:00", close: "20:30:00", closed: false };
    assert.equal(checklistAvailableMinutes(checklistDueMinutes("ON_OPENING", hours)!), 9 * 60);
    assert.equal(checklistAvailableMinutes(checklistDueMinutes("ON_CLOSING", hours)!), 19 * 60 + 30);
  });

  it("has no due time on closed days or without hours", () => {
    assert.equal(checklistDueMinutes("ON_OPENING", { open: "10:00", close: "18:00", closed: true }), null);
    assert.equal(checklistDueMinutes("ON_CLOSING", { open: "10:00", close: null, closed: false }), null);
  });

  it("converts between UTC and the makerspace timezone across DST", () => {
    assert.equal(localToDate("2026-01-15", 9 * 60).toISOString(), "2026-01-15T14:00:00.000Z");
    const summer = localToDate("2026-07-15", 9 * 60);
    assert.equal(summer.toISOString(), "2026-07-15T13:00:00.000Z");
    assert.deepEqual(getLocalTime(summer), { date: "2026-07-15", minutes: 9 * 60 });
  });
});
