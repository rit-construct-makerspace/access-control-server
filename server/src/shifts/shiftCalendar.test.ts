import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildCalendar, escapeText, foldLine } from "./shiftCalendar.js";

const now = new Date("2026-01-01T00:00:00Z");

describe("shiftCalendar", () => {
  it("escapes special characters", () => {
    assert.equal(escapeText("a,b;c\\d\ne"), "a\\,b\\;c\\\\d\\ne");
  });

  it("folds long lines at 75 octets without splitting characters", () => {
    const folded = foldLine("DESCRIPTION:" + "é".repeat(100));
    for (const part of folded.split("\r\n")) {
      assert.ok(Buffer.byteLength(part) <= 75);
    }
    assert.equal(folded.split("\r\n").map((p, i) => (i === 0 ? p : p.slice(1))).join(""), "DESCRIPTION:" + "é".repeat(100));
  });

  it("builds events in UTC with tentative status for pending shifts", () => {
    const ics = buildCalendar([
      { uid: "assignment-1@x", start: new Date("2026-02-03T14:00:00Z"), end: new Date("2026-02-03T18:30:00Z"), summary: "Shift", location: "Shop", tentative: true },
      { uid: "assignment-2@x", start: new Date("2026-02-04T14:00:00Z"), end: new Date("2026-02-04T16:00:00Z"), summary: "Other" }
    ], { name: "My shifts", now });
    assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n") && ics.endsWith("END:VCALENDAR\r\n"));
    assert.match(ics, /DTSTART:20260203T140000Z\r\n/);
    assert.match(ics, /DTEND:20260203T183000Z\r\n/);
    assert.match(ics, /STATUS:TENTATIVE\r\n/);
    assert.match(ics, /STATUS:CONFIRMED\r\n/);
    assert.match(ics, /LOCATION:Shop\r\n/);
    assert.equal(ics.split("BEGIN:VEVENT").length - 1, 2);
  });
});
