import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_SIGNUP_BLOCKS, ensureNameBlock, processSignupAnswers, validateSignupBlocks } from "./signupForm.js";

const NOW = new Date("2026-06-01");

test("default form is valid", () => {
  assert.doesNotThrow(() => validateSignupBlocks(DEFAULT_SIGNUP_BLOCKS));
});

test("validateSignupBlocks rejects duplicate ids and multiple pronouns questions", () => {
  assert.throws(() => validateSignupBlocks([
    { id: "a", type: "markdown", text: "x" },
    { id: "a", type: "markdown", text: "y" },
  ]), /Duplicate/);
  assert.throws(() => validateSignupBlocks([
    { id: "a", type: "question", questionType: "text", label: "A", isPronouns: true },
    { id: "b", type: "question", questionType: "text", label: "B", isPronouns: true },
  ]), /Only one/);
  assert.throws(() => validateSignupBlocks([
    { id: "a", type: "question", questionType: "select", label: "A" },
  ]), /option/);
});

test("students must answer required questions", () => {
  const result = processSignupAnswers(DEFAULT_SIGNUP_BLOCKS, { pronouns: "They / Them" }, "abc1234", NOW);
  assert.equal(result.ok, false);
});

test("pronouns answer is saved to the profile", () => {
  const result = processSignupAnswers(
    DEFAULT_SIGNUP_BLOCKS,
    { pronouns: " They / Them ", college: "CAD", expectedGraduation: "Fall 2027" },
    "abc1234",
    NOW
  );
  assert.deepEqual(result.ok && result.profile, { pronouns: "They / Them" });
});

test("select answers must be one of the options", () => {
  const result = processSignupAnswers(
    DEFAULT_SIGNUP_BLOCKS,
    { college: "NOPE", expectedGraduation: "Fall 2027" },
    "abc1234",
    NOW
  );
  assert.equal(result.ok, false);
});

test("hidden questions are skipped and use their hidden value", () => {
  const result = processSignupAnswers(DEFAULT_SIGNUP_BLOCKS, { pronouns: "" }, "faculty", NOW);
  assert.equal(result.ok, true);
  assert.equal(result.ok && result.answers.expectedGraduation, "Faculty");
  assert.equal(result.ok && result.answers.college, "");
});

test("required checkbox must be checked and custom answers are kept", () => {
  const blocks = validateSignupBlocks([
    { id: "agree", type: "question", questionType: "checkbox", label: "I agree", required: true },
    { id: "why", type: "question", questionType: "text", label: "Why?" },
  ]);
  assert.equal(processSignupAnswers(blocks, { agree: "false" }, "u").ok, false);
  const ok = processSignupAnswers(blocks, { agree: "true", why: "To make" }, "u");
  assert.deepEqual(ok.ok && ok.answers, { agree: "true", why: "To make" });
});

test("preferred name answer is saved and length limited", () => {
  const blocks = [{ id: "n", type: "question" as const, questionType: "text" as const, label: "Preferred name", isPreferredName: true }];
  const ok = processSignupAnswers(blocks, { n: "  Sam  " }, "abc1234");
  assert.equal(ok.ok && ok.profile.preferredName, "Sam");
  assert.equal(processSignupAnswers(blocks, { n: "x".repeat(51) }, "abc1234").ok, false);
});

test("the name block is added when missing and cannot be duplicated", () => {
  const blocks = validateSignupBlocks([{ id: "a", type: "markdown", text: "x" }]);
  assert.equal(blocks[blocks.length - 1].type, "name");
  assert.equal(ensureNameBlock(blocks).length, blocks.length);
  assert.throws(() => validateSignupBlocks([{ id: "n1", type: "name" }, { id: "n2", type: "name" }]), /once/);
});
