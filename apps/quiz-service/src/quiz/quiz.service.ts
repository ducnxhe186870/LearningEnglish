import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { prisma } from "@duancanhan/database";
import type { QuizConfig } from "../config/configuration";
import { GeminiQuizGenerator } from "./gemini-quiz.generator";
import { generateLocalQuiz } from "./local-quiz.generator";
import type { QuizQuestion, VocabLite } from "./quiz.types";

const DEFAULT_COUNT = 10;
const MAX_COUNT = 20;
/** Distractors need a small pool; below this we can't build 4-option questions. */
const MIN_VOCAB_FOR_MCQ = 4;

@Injectable()
export class QuizService {
  private readonly logger = new Logger(QuizService.name);
  private readonly useGemini: boolean;

  constructor(
    config: ConfigService,
    private readonly gemini: GeminiQuizGenerator,
  ) {
    this.useGemini = config.getOrThrow<QuizConfig["provider"]>("provider") === "gemini";
  }

  /**
   * Generate a quiz from the user's own vocabulary. Tries Gemini for smarter
   * sentences / distractors / explanations, and falls back to deterministic
   * local generation if Gemini is unconfigured, errors, or returns nothing.
   */
  async generate(
    userId: string,
    opts: { topicId?: string; count?: number },
  ): Promise<QuizQuestion[]> {
    const count = Math.min(Math.max(opts.count ?? DEFAULT_COUNT, 1), MAX_COUNT);
    const vocab = await this.loadVocab(userId, opts.topicId);
    if (vocab.length < MIN_VOCAB_FOR_MCQ) {
      // Too few words to build distractors — return whatever local can manage.
      return generateLocalQuiz(vocab, count);
    }

    if (this.useGemini) {
      try {
        const ai = await this.gemini.generate(vocab, count);
        if (ai.length > 0) return ai;
        this.logger.warn("Gemini returned no questions; falling back to local generation");
      } catch (err) {
        this.logger.error(`Gemini quiz generation failed: ${String(err)}`);
      }
    }
    return generateLocalQuiz(vocab, count);
  }

  private async loadVocab(userId: string, topicId?: string): Promise<VocabLite[]> {
    const rows = await prisma.vocabulary.findMany({
      where: { topic: { userId }, ...(topicId ? { topicId } : {}) },
      select: {
        id: true,
        word: true,
        ipa: true,
        partOfSpeech: true,
        vietnameseMeaning: true,
        exampleSentence: true,
      },
      take: 200,
    });
    return rows;
  }
}
