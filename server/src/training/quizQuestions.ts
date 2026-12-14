export const QUESTION_TYPES = ["MULTIPLE_CHOICE", "CHECKBOXES", "PICTURE_CHOICE", "PICTURE_CHECKBOXES", "DROPDOWN"];

export interface QuizQuestionLike {
  type: string;
  ungraded?: boolean;
}

export function isQuestion(item: QuizQuestionLike): boolean {
  return QUESTION_TYPES.includes(item.type);
}

/** Ungraded questions are collected for statistics but never count toward the grade. */
export function isGradedQuestion(item: QuizQuestionLike): boolean {
  return isQuestion(item) && !item.ungraded;
}

/** Percentage grade; a quiz with no graded questions is a pass. */
export function calculateGrade(correct: number, incorrect: number): number {
  const total = correct + incorrect;
  return total === 0 ? 100 : Math.round((correct / total) * 100);
}
