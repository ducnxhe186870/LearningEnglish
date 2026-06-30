/**
 * Frontend view models. The vocabulary primitives (word, IPA, CEFR, POS …)
 * come straight from the shared domain package so the UI never drifts from
 * what the AI / Learning services actually produce.
 */
import type {
  CefrLevel,
  PartOfSpeech,
  ProcessingStatus,
  VocabularyItem,
} from "@duancanhan/types";

export type { CefrLevel, PartOfSpeech, ProcessingStatus, VocabularyItem };

/** A vocabulary item enriched with the per-user learning state the UI shows. */
export interface VocabularyCard extends VocabularyItem {
  id: string;
  isFavorite: boolean;
}

/** A topic groups the vocabulary extracted from one or more documents. */
export interface Topic {
  id: string;
  title: string;
  category: string;
  description: string;
  wordCount: number;
  /** 0–100 mastery used for the progress bars on the dashboard. */
  mastery: number;
  icon: TopicIcon;
  words: VocabularyCard[];
}

export type TopicIcon = "biology" | "tech" | "travel" | "ai" | "business";

/** A file the user uploaded, shown in the Library / Upload screen. */
export interface UploadRecord {
  id: string;
  fileName: string;
  fileType: "pdf" | "docx" | "pptx" | "image";
  status: ProcessingStatusLite;
  wordCount?: number;
  error?: string;
}

/** Mirror of {@link ProcessingStatus} narrowed to the states the UI renders. */
export type ProcessingStatusLite = "processing" | "done" | "failed";

/** The exercise formats the quiz can present. */
export type QuizKind =
  | "fill-blank" // sentence with a gap; pick the missing word
  | "word-to-meaning" // shown a word; pick its Vietnamese meaning
  | "meaning-to-word" // shown a meaning; pick the matching word
  | "listening" // hear a word (TTS); pick what was said
  | "spelling"; // hear/see the meaning; type the word

/** A single quiz question. `kind` defaults to fill-blank when absent. */
export interface QuizQuestion {
  id: string;
  kind?: QuizKind;
  prompt: string;
  /** Word to pronounce for listening questions. */
  audioWord?: string;
  /** The canonical correct answer text (used by typed/spelling questions). */
  blankAnswer: string;
  options: { id: string; label: string }[];
  correctOptionId: string;
  explanation: string;
}

/** Items in the profile activity feed. */
export interface ActivityItem {
  id: string;
  kind: "achievement" | "review-due" | "streak" | "upload";
  title: string;
  detail: string;
  timeAgo: string;
}
