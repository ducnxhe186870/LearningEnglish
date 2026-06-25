import { type Provider } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { AiConfig } from "../config/configuration";
import { GeminiExtractor } from "./gemini.extractor";
import { StubExtractor } from "./stub.extractor";
import { VOCAB_EXTRACTOR, type VocabExtractor } from "./vocab-extractor";

/**
 * Picks the extractor at runtime: real Gemini when a key is configured,
 * otherwise the offline stub. Built in a factory so GoogleGenAI is never
 * instantiated without an API key.
 */
export const extractorProvider: Provider = {
  provide: VOCAB_EXTRACTOR,
  inject: [ConfigService],
  useFactory: (config: ConfigService): VocabExtractor => {
    const provider = config.getOrThrow<AiConfig["provider"]>("provider");
    return provider === "gemini" ? new GeminiExtractor(config) : new StubExtractor();
  },
};
