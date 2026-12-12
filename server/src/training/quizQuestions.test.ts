import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateGrade, isGradedQuestion, isQuestion } from "./quizQuestions.js";

test("new question types are questions", () => {
  for (const type of ["PICTURE_CHOICE", "PICTURE_CHECKBOXES", "DROPDOWN"]) {
    assert.ok(isQuestion({ type }));
    assert.ok(isGradedQuestion({ type }));
  }
  assert.ok(!isQuestion({ type: "TEXT" }));
});

test("ungraded questions are not graded", () => {
  assert.ok(!isGradedQuestion({ type: "DROPDOWN", ungraded: true }));
  assert.ok(!isGradedQuestion({ type: "MULTIPLE_CHOICE", ungraded: true }));
});

test("grade with no graded questions passes", () => {
  assert.equal(calculateGrade(0, 0), 100);
  assert.equal(calculateGrade(1, 1), 50);
});
