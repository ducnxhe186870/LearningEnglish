import type { CefrLevel, PartOfSpeech } from "./enums.js";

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
}
