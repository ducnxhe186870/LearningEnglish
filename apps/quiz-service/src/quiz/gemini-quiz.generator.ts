import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { GoogleGenAI, type Schema, Type } from "@google/genai";
import type { QuizConfig } from "../config/configuration";
import {
  type QuizKind,
  type QuizQuestion,
  type RawAiQuestion,
  type VocabLite,
} from "./quiz.types";
import { coerceKind, escapeRegExp, mcq } from "./quiz.util";

const QUESTION_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    word: { type: Type.STRING, description: "The source English word this question tests." },
    kind: {
      type: Type.STRING,
      description:
        "One of: fill-blank, word-to-meaning, meaning-to-word, listening, spelling.",
    },
    prompt: {
      type: Type.STRING,
      description:
        "The question text. For fill-blank: an English sentence with the target word replaced by '_______'. For word-to-meaning: the English word. For meaning-to-word: the Vietnamese meaning. For spelling: the Vietnamese meaning. For listening: leave empty.",
    },
    answer: {
      type: Type.STRING,
      description:
        "The correct option label: the Vietnamese meaning for word-to-meaning, otherwise the English word.",
    },
    distractors: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "Exactly 3 plausible but wrong options of the SAME type as `answer`. Empty array for spelling.",
    },
    explanation: {
      type: Type.STRING,
      description: "A short Vietnamese teaching note (≤140 chars) explaining the answer.",
    },
  },
  required: ["word", "kind", "prompt", "answer", "distractors", "explanation"],
};

const SYSTEM_PROMPT = `You are an English-learning quiz generator for Vietnamese learners.
Given a list of vocabulary items, create a varied multiple-format quiz.
Rules:
- Use ONLY the provided words. One question per word.
- Mix the kinds: fill-blank, word-to-meaning, meaning-to-word, listening, spelling.
- Distractors must be realistic, same-type, and never equal to the answer.
- fill-blank prompts must be natural English sentences containing exactly one '_______'.
- Explanations are concise and in Vietnamese.
Return JSON matching the schema only.`;

@Injectable()
export class GeminiQuizGenerator {
  private readonly logger = new Logger(GeminiQuizGenerator.name);
  private readonly client: GoogleGenAI;
  private readonly model: string;

  constructor(config: ConfigService) {
    const gemini = config.getOrThrow<QuizConfig["gemini"]>("gemini");
    this.client = new GoogleGenAI({ apiKey: gemini.apiKey });
    this.model = gemini.model;
  }

  /** Ask Gemini to craft a quiz, then assemble stable option ids server-side. */
  async generate(vocab: VocabLite[], count: number): Promise<QuizQuestion[]> {
    const picked = vocab.slice(0, count);
    const list = picked
      .map(
        (v, i) =>
          `${String(i + 1)}. word="${v.word}" pos="${v.partOfSpeech}" meaning="${v.vietnameseMeaning}" example="${v.exampleSentence}"`,
      )
      .join("\n");

    const response = await this.client.models.generateContent({
      model: this.model,
      contents: `Create ${String(picked.length)} quiz questions from these words:\n${list}`,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseSchema: { type: Type.ARRAY, items: QUESTION_SCHEMA },
      },
    });

    const raw = response.text ?? "[]";
    const parsed = this.parse(raw);
    const byWord = new Map(picked.map((v) => [v.word.toLowerCase(), v]));
    const questions = parsed
      .map((q, i) => this.assemble(q, byWord, i))
      .filter((q): q is QuizQuestion => q !== null);
    this.logger.log(`Gemini generated ${String(questions.length)} quiz questions`);
    return questions;
  }

  private parse(raw: string): (RawAiQuestion & { word: string })[] {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      this.logger.warn("Gemini quiz response was not valid JSON");
      return [];
    }
    if (!Array.isArray(parsed)) return [];
    const str = (v: unknown): string => (typeof v === "string" ? v : "");
    return parsed
      .filter((it): it is Record<string, unknown> => typeof it === "object" && it !== null)
      .map((it) => ({
        word: str(it.word),
        kind: str(it.kind),
        prompt: str(it.prompt),
        answer: str(it.answer),
        distractors: Array.isArray(it.distractors)
          ? it.distractors.filter((d): d is string => typeof d === "string")
          : [],
        explanation: str(it.explanation),
        blankAnswer: "",
      }));
  }

  /** Turn a raw AI question into the final shape, filling in TTS + option ids. */
  private assemble(
    q: RawAiQuestion & { word: string },
    byWord: Map<string, VocabLite>,
    index: number,
  ): QuizQuestion | null {
    const vocab = byWord.get(q.word.toLowerCase());
    if (!vocab) return null;
    const kind: QuizKind = coerceKind(q.kind, "word-to-meaning");
    const id = `q-${vocab.id}-${String(index)}`;
    const explanation = q.explanation || `${vocab.word}: ${vocab.vietnameseMeaning}`;

    if (kind === "spelling") {
      return {
        id,
        kind,
        prompt: q.prompt || vocab.vietnameseMeaning,
        audioWord: vocab.word,
        blankAnswer: vocab.word,
        options: [],
        correctOptionId: "",
        explanation,
      };
    }

    // word-to-meaning is answered with the Vietnamese meaning; all others with the word.
    const answer = kind === "word-to-meaning" ? vocab.vietnameseMeaning : vocab.word;
    const { options, correctOptionId } = mcq(answer, q.distractors);

    let prompt = q.prompt;
    if (kind === "fill-blank") {
      // Guarantee a single blank even if the model forgot one.
      const blankRe = new RegExp(`\\b${escapeRegExp(vocab.word)}\\b`, "i");
      if (!prompt.includes("___")) {
        prompt = blankRe.test(vocab.exampleSentence)
          ? vocab.exampleSentence.replace(blankRe, "_______")
          : `${vocab.vietnameseMeaning} — _______`;
      }
    } else if (kind === "word-to-meaning") {
      prompt = vocab.word;
    } else if (kind === "meaning-to-word") {
      prompt = vocab.vietnameseMeaning;
    } else if (kind === "listening") {
      prompt = "";
    }

    return {
      id,
      kind,
      prompt,
      ...(kind === "listening" ? { audioWord: vocab.word } : {}),
      blankAnswer: vocab.word,
      options,
      correctOptionId,
      explanation,
    };
  }
}
