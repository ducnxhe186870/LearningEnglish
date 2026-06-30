import type { CefrLevel, PartOfSpeech } from "./enums.js";

/**
 * Normalized bounding box of an object in a source image. All values are
 * fractions of the image dimensions in the range 0–1 (origin top-left), so they
 * render correctly regardless of the displayed image size.
 */
export interface VocabBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * A single vocabulary item as extracted by the AI service and persisted by
 * the Learning service. Mirrors the `vocabularies` table (minus DB-managed ids).
 */
export interface VocabularyItem {
  word: string;
  ipa: string;
  stress: string;
  partOfSpeech: PartOfSpeech;
  vietnameseMeaning: string;
  exampleSentence: string;
  cefrLevel: CefrLevel;
  /** Short grammar/usage note in Vietnamese (collocations, word forms, …). Optional. */
  grammarTip?: string;
  /** Bounding box of the object in the source image (image uploads only). Optional. */
  box?: VocabBox;
}
