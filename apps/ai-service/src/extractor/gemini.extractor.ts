import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  CefrLevel,
  PartOfSpeech,
  type VocabBox,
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
    grammarTip: { type: Type.STRING },
    box: {
      type: Type.ARRAY,
      items: { type: Type.NUMBER },
      description:
        "For a visible object in an image ONLY: [ymin, xmin, ymax, xmax] normalized to 0-1000. Omit for text/abstract words.",
    },
  },
  required: [
    "word",
    "ipa",
    "stress",
    "partOfSpeech",
    "vietnameseMeaning",
    "exampleSentence",
    "cefrLevel",
    "grammarTip",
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
                  "Return vocabulary words even if there is no written text in the image.\n\n" +
                  "BOUNDING BOXES: For each word that is a SINGLE, DISTINCT, PHYSICAL OBJECT you can " +
                  "point at (e.g. sofa, lamp, pillow, vase, table, chair, plant, painting, rug, tv), " +
                  "include box=[ymin, xmin, ymax, xmax] normalized 0-1000, drawn TIGHTLY around just " +
                  "that object's visible outline. " +
                  "Do NOT output a box for: materials or textures (wood, marble, fabric, leather), " +
                  "surfaces (wall, floor, ceiling), the whole room/scene, colors, or abstract words. " +
                  "Those words are still useful — just return them without a box. " +
                  "Each box must enclose ONE object only and must not span most of the image.",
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
    const box = this.toBox(it.box);
    return {
      word,
      ipa: str(it.ipa),
      stress: str(it.stress),
      partOfSpeech: this.toEnum(str(it.partOfSpeech), PartOfSpeech, PartOfSpeech.Noun),
      vietnameseMeaning: str(it.vietnameseMeaning),
      exampleSentence: str(it.exampleSentence),
      cefrLevel: this.toEnum(str(it.cefrLevel).toUpperCase(), CefrLevel, CefrLevel.B1),
      grammarTip: str(it.grammarTip) || undefined,
      ...(box ? { box } : {}),
    };
  }

  /** Convert Gemini's [ymin, xmin, ymax, xmax] (0-1000) into a normalized {x,y,w,h} (0-1). */
  private toBox(raw: unknown): VocabBox | undefined {
    if (!Array.isArray(raw) || raw.length < 4) return undefined;
    const nums = raw.slice(0, 4).map((n) => (typeof n === "number" ? n : Number(n)));
    if (nums.some((n) => !Number.isFinite(n))) return undefined;
    const [ymin, xmin, ymax, xmax] = nums as [number, number, number, number];
    const clamp = (n: number): number => Math.min(1, Math.max(0, n / 1000));
    const x = clamp(Math.min(xmin, xmax));
    const y = clamp(Math.min(ymin, ymax));
    const w = clamp(Math.max(xmin, xmax)) - x;
    const h = clamp(Math.max(ymin, ymax)) - y;
    if (w <= 0.02 || h <= 0.02) return undefined; // discard degenerate boxes
    // Discard near-whole-image boxes — these are backgrounds/materials, not a
    // pointable object, and read as "wrong" boxes in the UI.
    if (w * h > 0.85 || (w > 0.92 && h > 0.92)) return undefined;
    return { x, y, w, h };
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
