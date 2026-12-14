import assert from "node:assert/strict";
import { test } from "node:test";
import {
  fitsOpenHours,
  formatReservationAnswers,
  meetsReservationLeadTime,
  processReservationAnswers,
  ReservationBlock,
  validateReservationBlocks,
} from "./reservationForm.js";

const BLOCKS: ReservationBlock[] = [
  { id: "intro", type: "markdown", text: "Read the **rules**" },
  { id: "pic", type: "image", image: "rules.png" },
  { id: "purpose", type: "question", label: "Purpose", questionType: "short", required: true },
  { id: "material", type: "question", label: "Material", questionType: "single", options: ["PLA", "ABS"] },
  { id: "extras", type: "question", label: "Extras", questionType: "multi", options: ["Tools", "Help"] },
];

test("validateReservationBlocks rejects bad blocks", () => {
  assert.throws(() => validateReservationBlocks([
    { id: "a", type: "markdown", text: "x" },
    { id: "a", type: "markdown", text: "y" },
  ]), /Duplicate/);
  assert.throws(() => validateReservationBlocks([
    { id: "q", type: "question", label: "Q", questionType: "single", options: [] },
  ]), /option/);
  assert.throws(() => validateReservationBlocks([{ id: "i", type: "image" }]), /image/);
  assert.doesNotThrow(() => validateReservationBlocks(BLOCKS));
});

test("processReservationAnswers enforces required, choices and single answers", () => {
  assert.equal(processReservationAnswers(BLOCKS, {}).ok, false);
  assert.equal(processReservationAnswers(BLOCKS, { purpose: "x", material: "Wood" }).ok, false);
  assert.equal(processReservationAnswers(BLOCKS, { purpose: "x", material: ["PLA", "ABS"] }).ok, false);
  assert.equal(processReservationAnswers(BLOCKS, { purpose: "x", extras: ["Tools", "Nope"] }).ok, false);
});

test("meetsReservationLeadTime compares Eastern calendar days", () => {
  const now = new Date("2026-12-10T15:00:00Z");
  assert.equal(meetsReservationLeadTime(new Date("2026-12-13T15:00:00Z"), now, 3), true);
  assert.equal(meetsReservationLeadTime(new Date("2026-12-12T23:00:00Z"), now, 3), false);
  assert.equal(meetsReservationLeadTime(new Date("2026-12-10T20:00:00Z"), now, 0), true);
});

test("long answer questions allow longer text", () => {
  const blocks: ReservationBlock[] = [
    { id: "l", type: "question", label: "Details", questionType: "long" },
    { id: "s", type: "question", label: "Short", questionType: "short" },
  ];
  assert.doesNotThrow(() => validateReservationBlocks(blocks));
  const text = "x".repeat(2000);
  assert.equal(processReservationAnswers(blocks, { l: text }).ok, true);
  assert.equal(processReservationAnswers(blocks, { s: text }).ok, false);
});

test("processReservationAnswers keeps answered questions and formatting lists them", () => {
  const result = processReservationAnswers(BLOCKS, { purpose: " Prototype ", extras: ["Tools", "Help"] });
  assert.ok(result.ok);
  assert.deepEqual(result.answers.map((a) => a.id), ["purpose", "extras"]);
  assert.equal(formatReservationAnswers(result.answers), "*Purpose:* Prototype\n*Extras:* Tools, Help");
});

test("fitsOpenHours requires one day fully inside open hours (Eastern)", () => {
  const hours = { open: "09:00:00", close: "17:00:00", closed: false };
  // January is EST (UTC-5)
  assert.equal(fitsOpenHours(new Date("2027-01-12T14:00:00Z"), new Date("2027-01-12T16:00:00Z"), hours), true);
  assert.equal(fitsOpenHours(new Date("2027-01-12T13:30:00Z"), new Date("2027-01-12T16:00:00Z"), hours), false);
  assert.equal(fitsOpenHours(new Date("2027-01-12T20:00:00Z"), new Date("2027-01-12T22:30:00Z"), hours), false);
  assert.equal(fitsOpenHours(new Date("2027-01-12T20:00:00Z"), new Date("2027-01-13T15:00:00Z"), hours), false);
  assert.equal(fitsOpenHours(new Date("2027-01-12T14:00:00Z"), new Date("2027-01-12T16:00:00Z"), { ...hours, closed: true }), false);
  assert.equal(fitsOpenHours(new Date("2027-01-12T14:00:00Z"), new Date("2027-01-12T16:00:00Z"), undefined), false);
});
