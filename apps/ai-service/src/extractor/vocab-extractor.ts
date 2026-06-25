import type { VocabularyItem } from "@duancanhan/types";

export interface ExtractionInput {
  text?: string;
  image?: { base64: string; mimeType: string };
}

export interface ExtractionResult {
  items: VocabularyItem[];
  raw: unknown;
}

export interface VocabExtractor {
  extract(input: ExtractionInput): Promise<ExtractionResult>;
}

/** DI token for the chosen extractor implementation (Gemini or stub). */
export const VOCAB_EXTRACTOR = "VOCAB_EXTRACTOR";

export const VOCAB_PROMPT = [
  "You are an English vocabulary tutor for Vietnamese learners.",
  "Extract the most useful vocabulary words from the provided content.",
  "For each word return: word, ipa (IPA pronunciation), stress (stressed syllable),",
  "partOfSpeech, vietnameseMeaning (in Vietnamese), exampleSentence, and cefrLevel (A1-C2).",
  "Return at most 20 items. Respond with JSON only.",
].join(" ");
