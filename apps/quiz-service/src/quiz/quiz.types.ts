/** The exercise formats the quiz can present (mirrors the frontend QuizKind). */
export type QuizKind =
  | "fill-blank"
  | "word-to-meaning"
  | "meaning-to-word"
  | "listening"
  | "spelling";

export interface QuizOption {
  id: string;
  label: string;
}

/** A single quiz question — the exact shape the frontend consumes. */
export interface QuizQuestion {
  id: string;
  kind: QuizKind;
  prompt: string;
  /** English word to pronounce (TTS) for listening / spelling questions. */
  audioWord?: string;
  /** Canonical correct answer text (used by typed / spelling questions). */
  blankAnswer: string;
  options: QuizOption[];
  correctOptionId: string;
  explanation: string;
}

/** Minimal vocabulary projection the generators need. */
export interface VocabLite {
  id: string;
  word: string;
  ipa: string;
  partOfSpeech: string;
  vietnameseMeaning: string;
  exampleSentence: string;
}

/**
 * Loosely-typed question as Gemini returns it (before the server assembles
 * stable option ids). Distractors + answer are plain strings.
 */
export interface RawAiQuestion {
  kind: string;
  prompt: string;
  answer: string;
  distractors: string[];
  audioWord?: string;
  blankAnswer: string;
  explanation: string;
}

export const QUIZ_KINDS: QuizKind[] = [
  "fill-blank",
  "word-to-meaning",
  "meaning-to-word",
  "listening",
  "spelling",
];
