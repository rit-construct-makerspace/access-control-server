export type SignupQuestionType = "text" | "select" | "checkbox";

export interface SignupBlock {
  id: string;
  type: "markdown" | "image" | "question" | "name";
  text?: string;
  image?: string;
  alt?: string;
  label?: string;
  questionType?: SignupQuestionType;
  required?: boolean;
  /** "value|Label" or just "Label" */
  options?: string[];
  graduationOptions?: boolean;
  isPronouns?: boolean;
  /** question: the answer is saved as the user's preferred name, shown on the staff on shift page */
  isPreferredName?: boolean;
  suggestions?: string[];
  hideForUsernameRegex?: string;
  hiddenValue?: string;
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

export function isHidden(block: SignupBlock, username: string): boolean {
  if (!block.hideForUsernameRegex) {
    return false;
  }
  try {
    return new RegExp(block.hideForUsernameRegex).test(username);
  } catch {
    return false;
  }
}
