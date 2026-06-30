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
  "Build a list of the most useful English vocabulary from the provided content.",
  "If the content is an image: first read any visible English text, AND also identify the",
  "objects, people, actions, places, and concepts you can see in the picture",
  "(e.g. monitor, keyboard, headphones, desk, plant, speaker, controller).",
  "Turn what you see into vocabulary words even when the image contains no written text.",
  "If the content is text: extract the most useful vocabulary words from it.",
  "For each word return: word, ipa (IPA pronunciation), stress (stressed syllable),",
  "partOfSpeech, vietnameseMeaning (in Vietnamese), exampleSentence, cefrLevel (A1-C2),",
  "and grammarTip: a SHORT grammar/usage note in Vietnamese (e.g. common collocations,",
  "irregular forms, countable/uncountable, preposition it goes with). Keep grammarTip under 140 characters.",
  "Return between 5 and 20 items. Never return an empty list if the image shows anything.",
  "Respond with JSON only.",
].join(" ");
