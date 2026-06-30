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
}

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
    const cachedItems = cached
      ? ((cached.rawGeminiResponse as unknown as CachedAnalysis).items ?? [])
      : [];

    // Only trust a non-empty cached result; re-run AI for empty ones so a
    // previously-failed extraction isn't pinned forever.
    if (cached && cachedItems.length > 0) {
      items = cachedItems;
      raw = cached.rawGeminiResponse;
      this.logger.log(`[${ctx.requestId}] cache HIT for ${ctx.contentHash.slice(0, 12)} — skip AI`);
    } else {
      const result = await this.extractor.extract(input);
      items = this.dedupe(result.items);
      raw = { items, source: result.raw };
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
