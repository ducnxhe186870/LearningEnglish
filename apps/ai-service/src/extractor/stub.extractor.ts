import { Injectable, Logger } from "@nestjs/common";
import { CefrLevel, PartOfSpeech, type VocabularyItem } from "@duancanhan/types";
import type { ExtractionInput, ExtractionResult, VocabExtractor } from "./vocab-extractor";

/**
 * Deterministic offline extractor used when no GEMINI_API_KEY is configured.
 * Lets the full event pipeline run locally without calling a paid API.
 */
@Injectable()
export class StubExtractor implements VocabExtractor {
  private readonly logger = new Logger(StubExtractor.name);

  extract(input: ExtractionInput): Promise<ExtractionResult> {
    this.logger.warn("Using STUB extractor (no GEMINI_API_KEY set) — results are placeholders");

    const isImage = Boolean(input.image);
    const words = this.pickWords(input.text);
    const items: VocabularyItem[] = words.map((word, i) => ({
      word,
      ipa: `/${word}/`,
      stress: word,
      partOfSpeech: PartOfSpeech.Noun,
      vietnameseMeaning: `nghĩa của "${word}"`,
      exampleSentence: `This is an example with the word ${word}.`,
      cefrLevel: CefrLevel.B1,
      grammarTip: `Mẹo ngữ pháp mẫu cho "${word}".`,
      // Demo boxes so the image-hotspot UI is exercisable without a real API key.
      ...(isImage ? { box: { x: 0.25 + i * 0.05, y: 0.3, w: 0.3, h: 0.3 } } : {}),
    }));

    return Promise.resolve({ items, raw: { provider: "stub" } });
  }

  private pickWords(text: string | undefined): string[] {
    if (!text) {
      return ["ubiquitous"]; // image path has no text in stub mode
    }
    const unique = [
      ...new Set(
        text
          .toLowerCase()
          .replace(/[^a-z\s]/g, " ")
          .split(/\s+/)
          .filter((w) => w.length >= 6),
      ),
    ];
    return unique.slice(0, 5);
  }
}
