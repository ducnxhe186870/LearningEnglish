import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  CefrLevel,
  PartOfSpeech,
  type VocabularyItem,
} from "@duancanhan/types";
import { type ContentListUnion, GoogleGenAI, type Schema, Type } from "@google/genai";
import type { AiConfig } from "../config/configuration";
import {
  type ExtractionInput,
  type ExtractionResult,
  VOCAB_PROMPT,
  type VocabExtractor,
} from "./vocab-extractor";

const ITEM_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    word: { type: Type.STRING },
    ipa: { type: Type.STRING },
    stress: { type: Type.STRING },
    partOfSpeech: { type: Type.STRING },
    vietnameseMeaning: { type: Type.STRING },
    exampleSentence: { type: Type.STRING },
    cefrLevel: { type: Type.STRING },
  },
  required: [
    "word",
    "ipa",
    "stress",
    "partOfSpeech",
    "vietnameseMeaning",
    "exampleSentence",
    "cefrLevel",
  ],
};

@Injectable()
export class GeminiExtractor implements VocabExtractor {
  private readonly logger = new Logger(GeminiExtractor.name);
  private readonly client: GoogleGenAI;
  private readonly model: string;

  constructor(config: ConfigService) {
    const gemini = config.getOrThrow<AiConfig["gemini"]>("gemini");
    this.client = new GoogleGenAI({ apiKey: gemini.apiKey });
    this.model = gemini.model;
  }

  async extract(input: ExtractionInput): Promise<ExtractionResult> {
    const contents: ContentListUnion = input.image
      ? [
          {
            role: "user",
            parts: [
              { inlineData: { mimeType: input.image.mimeType, data: input.image.base64 } },
              {
                text:
                  "Look at this image and build English vocabulary from it. " +
                  "Read any text shown, and also name the objects, places, and actions you can see. " +
                  "Return vocabulary words even if there is no written text in the image.",
              },
            ],
          },
        ]
      : (input.text ?? "");

    const response = await this.client.models.generateContent({
      model: this.model,
      contents,
      config: {
        systemInstruction: VOCAB_PROMPT,
        responseMimeType: "application/json",
        responseSchema: { type: Type.ARRAY, items: ITEM_SCHEMA },
      },
    });

    const raw = response.text ?? "[]";
    const items = this.parse(raw);
    this.logger.log(`Gemini returned ${String(items.length)} vocabulary items`);
    return { items, raw };
  }

  private parse(raw: string): VocabularyItem[] {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      this.logger.warn("Gemini response was not valid JSON");
      return [];
    }
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter((it): it is Record<string, unknown> => typeof it === "object" && it !== null)
      .map((it) => this.coerce(it))
      .filter((it): it is VocabularyItem => it !== null);
  }

  private coerce(it: Record<string, unknown>): VocabularyItem | null {
    const word = typeof it.word === "string" ? it.word.trim() : "";
    if (!word) {
      return null;
    }
    const str = (v: unknown): string => (typeof v === "string" ? v : "");
    return {
      word,
      ipa: str(it.ipa),
      stress: str(it.stress),
      partOfSpeech: this.toEnum(str(it.partOfSpeech), PartOfSpeech, PartOfSpeech.Noun),
      vietnameseMeaning: str(it.vietnameseMeaning),
      exampleSentence: str(it.exampleSentence),
      cefrLevel: this.toEnum(str(it.cefrLevel).toUpperCase(), CefrLevel, CefrLevel.B1),
    };
  }

  private toEnum<T extends Record<string, string>>(
    value: string,
    enumObj: T,
    fallback: T[keyof T],
  ): T[keyof T] {
    const values = Object.values(enumObj);
    return (values.includes(value) ? value : fallback) as T[keyof T];
  }
}
