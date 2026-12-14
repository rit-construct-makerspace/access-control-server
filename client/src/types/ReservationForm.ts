export type ReservationQuestionType = "short" | "long" | "single" | "multi";

export interface ReservationBlock {
  id: string;
  type: "markdown" | "image" | "question";
  text?: string;
  image?: string;
  alt?: string;
  label?: string;
  questionType?: ReservationQuestionType;
  required?: boolean;
  options?: string[];
}

export function parseReservationBlocks(json: string | null | undefined): ReservationBlock[] {
  if (!json) {
    return [];
  }
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Answers keyed by question id; every answer is a list of chosen/entered values */
export type ReservationAnswers = Record<string, string[]>;

/** The label of the first required question that has no answer, if any */
export function firstMissingAnswer(blocks: ReservationBlock[], answers: ReservationAnswers): string | undefined {
  return blocks.find(
    (b) => b.type === "question" && b.required && !(answers[b.id] ?? []).some((v) => v.trim() !== "")
  )?.label;
}
