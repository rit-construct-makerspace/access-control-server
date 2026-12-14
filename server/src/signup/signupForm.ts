// The sign-up form shown to new users is a list of blocks an admin can edit:
// markdown text, images and questions. All answers are stored on the user by
// block id; one question may also be marked as the user's pronouns and one as their preferred name.

import { normalizePreferredName } from "../users/preferredName.js";

export type SignupQuestionType = "text" | "select" | "checkbox";

export interface SignupBlock {
  id: string;
  type: "markdown" | "image" | "question" | "name";
  /** markdown: the text */
  text?: string;
  /** image: uploaded file id or URL */
  image?: string;
  /** image: alt text */
  alt?: string;
  /** question: the prompt shown to the user */
  label?: string;
  questionType?: SignupQuestionType;
  required?: boolean;
  /** select: "value|Label" or just "Label" */
  options?: string[];
  /** select: generate options for upcoming graduation semesters instead of using `options` */
  graduationOptions?: boolean;
  /** question: the answer is saved as the user's pronouns, which are shown on staff displays */
  isPronouns?: boolean;
  /** question: the answer is saved as the user's preferred name, shown on the staff on shift page */
  isPreferredName?: boolean;
  /** text: quick-fill chips shown under the input */
  suggestions?: string[];
  /** question: hidden (and not required) for usernames matching this regex */
  hideForUsernameRegex?: string;
  /** question: answer recorded when the question is hidden */
  hiddenValue?: string;
}

export type SignupAnswers = Record<string, string>;

const COLLEGES = [
  "CAD - College of Art and Design",
  "CET - College of Engineering Technology",
  "CHST - College of Health Sciences and Technology",
  "CLA - College of Liberal Arts",
  "COS - College of Science",
  "GCCIS - B. Thomas Golisano College of Computing and Information Sciences",
  "GIS - Golisano Institute for Sustainability",
  "KGCOE - Kate Gleason College of Engineering",
  "NTID - National Technical Institute for the Deaf",
  "SCB - Saunders College of Business",
  "SOIS - School of Individualized Study",
];

const FACULTY_REGEX = "^[a-z]+$";

export const DEFAULT_SIGNUP_BLOCKS: SignupBlock[] = [
  {
    id: "intro",
    type: "markdown",
    text: "# Welcome to **{{title}}!**\n\n{{title}} is the gateway to accessing trainings and equipment at our makerspaces. Join a community of creative thinkers and makers, and use our tools and machinery to bring your project to life.\n\nBefore you get started, please answer a few questions to finish setting up your account.",
  },
  { id: "name", type: "name" },
  {
    id: "pronouns",
    type: "question",
    questionType: "text",
    label: "Pronouns",
    isPronouns: true,
    suggestions: ["He / Him", "She / Her", "They / Them"],
  },
  {
    id: "college",
    type: "question",
    questionType: "select",
    label: "College",
    required: true,
    options: COLLEGES.map((c) => `${c.split(" ")[0]}|${c}`),
    hideForUsernameRegex: FACULTY_REGEX,
  },
  {
    id: "expectedGraduation",
    type: "question",
    questionType: "select",
    label: "Expected Graduation",
    required: true,
    graduationOptions: true,
    hideForUsernameRegex: FACULTY_REGEX,
    hiddenValue: "Faculty",
  },
];

/** The name shown from SSO is always on the form (it can be moved, not removed); older forms get it at the end */
export function ensureNameBlock(blocks: SignupBlock[]): SignupBlock[] {
  return blocks.some((b) => b.type === "name") ? blocks : [...blocks, { id: "name", type: "name" }];
}

export function graduationOptions(now: Date = new Date()): string[] {
  const year = now.getFullYear();
  const dates: string[] = [];
  for (let i = 0; i < 6; i++) {
    for (const semester of ["Spring", "Summer", "Fall"]) {
      dates.push(`${semester} ${year + i}`);
    }
  }
  return dates;
}

export function parseOption(option: string): { value: string; label: string } {
  const index = option.indexOf("|");
  if (index === -1) {
    return { value: option.trim(), label: option.trim() };
  }
  return { value: option.slice(0, index).trim(), label: option.slice(index + 1).trim() };
}

export function optionValues(block: SignupBlock, now?: Date): string[] {
  if (block.graduationOptions) {
    return graduationOptions(now);
  }
  return (block.options ?? []).map((o) => parseOption(o).value);
}

function safeRegex(pattern: string | undefined): RegExp | null {
  if (!pattern) {
    return null;
  }
  try {
    return new RegExp(pattern);
  } catch {
    return null;
  }
}

export function isHidden(block: SignupBlock, username: string): boolean {
  return safeRegex(block.hideForUsernameRegex)?.test(username) ?? false;
}

/** Checks the shape of an admin-edited form, throwing a readable error for the first problem */
export function validateSignupBlocks(input: unknown): SignupBlock[] {
  if (!Array.isArray(input)) {
    throw new Error("Sign-up form must be a list of blocks");
  }
  const ids = new Set<string>();
  let nameBlocks = 0;
  let pronounsBlocks = 0;
  let preferredNameBlocks = 0;
  for (const raw of input) {
    const block = raw as SignupBlock;
    if (!block || typeof block !== "object" || typeof block.id !== "string" || block.id.trim() === "") {
      throw new Error("Every block needs an id");
    }
    if (ids.has(block.id)) {
      throw new Error(`Duplicate block id "${block.id}"`);
    }
    ids.add(block.id);

    if (block.type === "markdown") {
      continue;
    }
    if (block.type === "name") {
      if (++nameBlocks > 1) {
        throw new Error("The full name can only appear once");
      }
      continue;
    }
    if (block.type === "image") {
      if (!block.image) {
        throw new Error("Image blocks need an image");
      }
      continue;
    }
    if (block.type !== "question") {
      throw new Error(`Unknown block type "${String(block.type)}"`);
    }
    if (!block.label?.trim()) {
      throw new Error("Questions need a label");
    }
    if (!["text", "select", "checkbox"].includes(block.questionType ?? "")) {
      throw new Error(`Question "${block.label}" has an unknown type`);
    }
    if (block.questionType === "select" && !block.graduationOptions && !(block.options?.length)) {
      throw new Error(`Question "${block.label}" needs at least one option`);
    }
    if (block.hideForUsernameRegex && !safeRegex(block.hideForUsernameRegex)) {
      throw new Error(`Question "${block.label}" has an invalid hide pattern`);
    }
    if (block.isPronouns && block.isPreferredName) {
      throw new Error(`Question "${block.label}" can't be both pronouns and preferred name`);
    }
    if (block.isPreferredName && ++preferredNameBlocks > 1) {
      throw new Error("Only one question can be used as the preferred name");
    }
    if (block.isPronouns && ++pronounsBlocks > 1) {
      throw new Error("Only one question can be used as pronouns");
    }
  }
  return ensureNameBlock(input as SignupBlock[]);
}

export type SignupSubmissionResult =
  | { ok: true; answers: SignupAnswers; profile: { pronouns?: string; preferredName?: string | null } }
  | { ok: false; message: string };

/** Validates a user's answers against the form and works out what to store */
export function processSignupAnswers(
  blocks: SignupBlock[],
  submitted: Record<string, unknown>,
  username: string,
  now?: Date
): SignupSubmissionResult {
  const answers: SignupAnswers = {};
  const profile: { pronouns?: string; preferredName?: string | null } = {};

  for (const block of blocks) {
    if (block.type !== "question") {
      continue;
    }
    const label = block.label ?? block.id;
    let value: string;

    if (isHidden(block, username)) {
      value = block.hiddenValue ?? "";
    } else {
      const raw = submitted[block.id];
      value = typeof raw === "string" ? raw.trim() : "";

      if (block.questionType === "checkbox") {
        value = value === "true" ? "true" : "";
      }
      if (block.required && value === "") {
        return { ok: false, message: block.questionType === "checkbox" ? `Please agree to: ${label}` : `Please answer: ${label}` };
      }
      if (value !== "" && block.questionType === "select" && !optionValues(block, now).includes(value)) {
        return { ok: false, message: `Invalid answer for: ${label}` };
      }
      if (value.length > 1000) {
        return { ok: false, message: `Answer too long: ${label}` };
      }
    }

    answers[block.id] = value;
    if (block.isPronouns) {
      profile.pronouns = value;
    }
    if (block.isPreferredName) {
      const preferred = normalizePreferredName(value);
      if (!preferred.ok) {
        return { ok: false, message: preferred.message };
      }
      profile.preferredName = preferred.value;
    }
  }

  return { ok: true, answers, profile };
}
