import { ForbiddenException, Injectable, Logger } from "@nestjs/common";
import { EVENTS, type VocabExtractedPayload } from "@duancanhan/contracts";
import { type Flashcard, prisma, type Topic, type Vocabulary } from "@duancanhan/database";
import { EventPublisher } from "../events/event-publisher.service";
import type { CreateTopicDto } from "./dto";

const DEFAULT_TOPIC_TITLE = "Imported Vocabulary";

@Injectable()
export class LearningService {
  private readonly logger = new Logger(LearningService.name);

  constructor(private readonly publisher: EventPublisher) {}

  /** Consume AI output: persist vocab + auto-generate flashcards, then signal readiness. */
  async handleVocabExtracted(payload: VocabExtractedPayload): Promise<void> {
    const topicId = await this.ensureTopic(payload.userId, payload.topicId);
    let created = 0;

    for (const item of payload.items) {
      const existing = await prisma.vocabulary.findFirst({
        where: { topicId, word: item.word },
      });
      if (existing) {
        continue;
      }
      const vocab = await prisma.vocabulary.create({
        data: {
          topicId,
          fileId: payload.fileId,
          word: item.word,
          ipa: item.ipa,
          stress: item.stress,
          partOfSpeech: item.partOfSpeech,
          vietnameseMeaning: item.vietnameseMeaning,
          exampleSentence: item.exampleSentence,
          cefrLevel: item.cefrLevel,
        },
      });
      await prisma.flashcard.create({
        data: {
          vocabularyId: vocab.id,
          frontContent: vocab.word,
          backContent: `${vocab.vietnameseMeaning}\n\n${vocab.exampleSentence}`,
        },
      });
      created++;
    }

    await this.publisher.publish(EVENTS.VocabReady, {
      requestId: payload.requestId,
      userId: payload.userId,
      topicId,
      contentHash: payload.contentHash,
      fileId: payload.fileId,
      vocabCount: created,
    });
    this.logger.log(`[${payload.requestId}] persisted ${String(created)} vocab into topic ${topicId}`);
  }

  private async ensureTopic(userId: string, topicId: string | undefined): Promise<string> {
    if (topicId) {
      const owned = await prisma.topic.findFirst({ where: { id: topicId, userId } });
      if (owned) {
        return owned.id;
      }
    }
    const existing = await prisma.topic.findFirst({
      where: { userId, title: DEFAULT_TOPIC_TITLE },
    });
    if (existing) {
      return existing.id;
    }
    const topic = await prisma.topic.create({
      data: { userId, title: DEFAULT_TOPIC_TITLE, description: "Auto-created from uploads" },
    });
    return topic.id;
  }

  // ── Read / write APIs (behind the gateway's JWT) ──────────────

  listTopics(userId: string): Promise<Topic[]> {
    return prisma.topic.findMany({ where: { userId }, orderBy: { createdAt: "desc" } });
  }

  createTopic(userId: string, dto: CreateTopicDto): Promise<Topic> {
    return prisma.topic.create({
      data: { userId, title: dto.title, description: dto.description },
    });
  }

  async listVocabularies(userId: string, topicId: string): Promise<Vocabulary[]> {
    await this.assertTopicOwner(userId, topicId);
    return prisma.vocabulary.findMany({
      where: { topicId },
      orderBy: { createdAt: "desc" },
    });
  }

  async getFlashcard(userId: string, vocabularyId: string): Promise<Flashcard> {
    const flashcard = await prisma.flashcard.findUnique({
      where: { vocabularyId },
      include: { vocabulary: { include: { topic: true } } },
    });
    if (!flashcard || flashcard.vocabulary.topic.userId !== userId) {
      throw new ForbiddenException("Flashcard not found");
    }
    return flashcard;
  }

  private async assertTopicOwner(userId: string, topicId: string): Promise<void> {
    const topic = await prisma.topic.findFirst({ where: { id: topicId, userId } });
    if (!topic) {
      throw new ForbiddenException("Topic not found");
    }
  }
}
