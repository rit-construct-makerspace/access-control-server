export enum QuizItemType {
  MultipleChoice = "MULTIPLE_CHOICE",
  Checkboxes = "CHECKBOXES",
  PictureChoice = "PICTURE_CHOICE",
  PictureCheckboxes = "PICTURE_CHECKBOXES",
  Dropdown = "DROPDOWN",
  Text = "TEXT",
  YoutubeEmbed = "YOUTUBE_EMBED",
  ImageEmbed = "IMAGE_EMBED",
  PdfEmbed = "PDF_EMBED"
}

export const SINGLE_ANSWER_TYPES = [QuizItemType.MultipleChoice, QuizItemType.PictureChoice, QuizItemType.Dropdown];
export const MULTI_ANSWER_TYPES = [QuizItemType.Checkboxes, QuizItemType.PictureCheckboxes];
export const QUESTION_TYPES = [...SINGLE_ANSWER_TYPES, ...MULTI_ANSWER_TYPES];
export const PICTURE_TYPES = [QuizItemType.PictureChoice, QuizItemType.PictureCheckboxes];

export interface Option {
  id: string;
  text: string;
  correct: boolean;
}

export interface QuizItem {
  id: string;
  type: QuizItemType;
  text: string;
  options?: Option[];
  correctAnswers?: number;
  /** Collected for statistics only; excluded from the grade */
  ungraded?: boolean;
  hint?: string;
  affirmation?: string;
}

export interface Moduledraft {
  name: string;
  archived: boolean;
  quiz: QuizItem[];
}

export interface ReservationPrompt {
  promptText?: string;
  enabled: boolean;
}

export interface Module {
  id: number;
  name: string;
  archived: boolean;
  quiz: QuizItem[];
  reservationPrompt: ReservationPrompt;
  isLocked?: boolean;
  makerspaceID: number | null;
  expires: boolean
  staffOnly?: boolean
}

export interface Submission {
  id: number;
  moduleID: number;
  makerID: number;
  submissionDate: string;
  passed: boolean;
  expirationDate: string;
}
