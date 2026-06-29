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

/** A single quiz question (fill-in-the-blank, matching the design). */
export interface QuizQuestion {
  id: string;
  prompt: string;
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
