import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  EVENTS,
  type FileUploadedPayload,
  type TextExtractedPayload,
} from "@duancanhan/contracts";
import { prisma } from "@duancanhan/database";
import type { VocabularyItem } from "@duancanhan/types";
import { EventPublisher } from "../events/event-publisher.service";
import { ObjectReader, guessImageMime } from "../storage/object-reader.service";
import { VOCAB_EXTRACTOR, type VocabExtractor } from "../extractor/vocab-extractor";

interface ProcessContext {
  requestId: string;
  userId: string;
  topicId?: string;
  contentHash: string;
  fileId: string;
}

interface CachedAnalysis {
  items: VocabularyItem[];
  version?: number;
}

/**
 * Bump when the extraction prompt / box rules change so previously-cached
 * analyses are treated as stale and re-run on the next upload of that content.
 */
const EXTRACTION_VERSION = 2;

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    @Inject(VOCAB_EXTRACTOR) private readonly extractor: VocabExtractor,
    private readonly reader: ObjectReader,
    private readonly publisher: EventPublisher,
  ) {}

  async handleFileUploaded(payload: FileUploadedPayload): Promise<void> {
    const base64 = await this.reader.getBase64(payload.r2Key);
    await this.process(payload, {
      image: { base64, mimeType: guessImageMime(payload.r2Key) },
    });
  }

  async handleTextExtracted(payload: TextExtractedPayload): Promise<void> {
    await this.process(payload, { text: payload.extractedText });
  }

  private async process(
    ctx: ProcessContext,
    input: { text?: string; image?: { base64: string; mimeType: string } },
  ): Promise<void> {
    let items: VocabularyItem[];
    let raw: unknown;

    // Cost guardrail: reuse a prior analysis with the same content hash.
    const cached = await prisma.analysisResult.findFirst({
      where: { contentHash: ctx.contentHash, status: "done" },
    });
    const cachedRaw = cached
      ? (cached.rawGeminiResponse as unknown as CachedAnalysis)
      : null;
    const cachedItems = cachedRaw?.items ?? [];

    // Reuse a cached result only when it is non-empty AND produced by the current
    // extraction version — so a prompt/box-rule change (version bump) forces a
    // fresh run on the next upload of that content, replacing stale boxes.
    const useCache =
      cached && cachedItems.length > 0 && cachedRaw?.version === EXTRACTION_VERSION;
    if (useCache) {
      items = cachedItems;
      raw = cached.rawGeminiResponse;
      this.logger.log(`[${ctx.requestId}] cache HIT for ${ctx.contentHash.slice(0, 12)} — skip AI`);
    } else {
      let result: { items: VocabularyItem[]; raw: unknown };
      try {
        result = await this.extractor.extract(input);
      } catch (err) {
        // Surface the failure: mark the analysis 'failed' so the UI stops showing
        // a perpetual "processing" / silent 0-words state, then rethrow to log.
        this.logger.error(`[${ctx.requestId}] extraction FAILED: ${String(err)}`);
        await prisma.analysisResult.upsert({
          where: { fileId: ctx.fileId },
          create: {
            fileId: ctx.fileId,
            contentHash: ctx.contentHash,
            rawGeminiResponse: { error: String(err) },
            status: "failed",
          },
          update: {
            contentHash: ctx.contentHash,
            rawGeminiResponse: { error: String(err) },
            status: "failed",
          },
        });
        throw err;
      }
      items = this.dedupe(result.items);
      raw = { items, source: result.raw, version: EXTRACTION_VERSION };
      this.logger.log(`[${ctx.requestId}] extracted ${String(items.length)} items (cache miss)`);
    }

    const analysis = await prisma.analysisResult.upsert({
      where: { fileId: ctx.fileId },
      create: {
        fileId: ctx.fileId,
        contentHash: ctx.contentHash,
        rawGeminiResponse: raw as object,
        status: "done",
      },
      update: { contentHash: ctx.contentHash, rawGeminiResponse: raw as object, status: "done" },
    });

    await this.publisher.publish(EVENTS.VocabExtracted, {
      requestId: ctx.requestId,
      userId: ctx.userId,
      topicId: ctx.topicId,
      contentHash: ctx.contentHash,
      fileId: ctx.fileId,
      analysisResultId: analysis.id,
      items,
    });
    this.logger.log(`[${ctx.requestId}] published VocabExtracted (${String(items.length)} items)`);
  }

  private dedupe(items: VocabularyItem[]): VocabularyItem[] {
    const seen = new Set<string>();
    return items.filter((it) => {
      const key = it.word.toLowerCase();
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }
}
