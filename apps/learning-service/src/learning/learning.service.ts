import { ForbiddenException, Injectable, Logger } from "@nestjs/common";
import { EVENTS, type VocabExtractedPayload } from "@duancanhan/contracts";
import { type Flashcard, Prisma, prisma, type Topic, type Vocabulary } from "@duancanhan/database";
import { EventPublisher } from "../events/event-publisher.service";
import type { CreateTopicDto } from "./dto";

const DEFAULT_TOPIC_TITLE = "Imported Vocabulary";

/** SM-2 review intervals in days, indexed by repetition level. */
const SM2_INTERVALS = [1, 3, 7, 15, 30];
/** Repetition level at which a word counts as "mastered". */
const MASTERY_LEVEL = 3;

/** Midnight (UTC) of the given date — used for day-granular streak math. */
function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export interface TopicSummary {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  createdAt: Date;
  wordCount: number;
  mastery: number;
}

export interface UpdateVocabularyInput {
  word?: string;
  ipa?: string;
  vietnameseMeaning?: string;
  exampleSentence?: string;
  isFavorite?: boolean;
}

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
        // Word already in this topic (re-upload / overlapping content). Re-associate
        // it with the current file and refresh its bounding box from THIS analysis
        // (set the new box, or clear a stale one if the word is no longer a boxed
        // object) so the per-file view is correct and never silently empty.
        await prisma.vocabulary.update({
          where: { id: existing.id },
          data: {
            fileId: payload.fileId,
            box: item.box
              ? (item.box as unknown as Prisma.InputJsonValue)
              : Prisma.DbNull,
          },
        });
        created++;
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
          grammarTip: item.grammarTip ?? null,
          ...(item.box ? { box: item.box as unknown as Prisma.InputJsonValue } : {}),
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

  /** Topics for a user, enriched with vocab count and mastery % (real data). */
  async listTopics(userId: string): Promise<TopicSummary[]> {
    const topics = await prisma.topic.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { vocabularies: true } } },
    });
    const masteredByTopic = await this.masteredCountByTopic(userId);
    return topics.map((t) => {
      const wordCount = t._count.vocabularies;
      const mastered = masteredByTopic.get(t.id) ?? 0;
      return {
        id: t.id,
        userId: t.userId,
        title: t.title,
        description: t.description,
        createdAt: t.createdAt,
        wordCount,
        mastery: wordCount > 0 ? Math.round((mastered / wordCount) * 100) : 0,
      };
    });
  }

  /** Dashboard counters computed from real tables. */
  async getStats(userId: string): Promise<{
    wordsMastered: number;
    reviewsDue: number;
    topicsCount: number;
    wordsTotal: number;
    xp: number;
    currentStreak: number;
    longestStreak: number;
    dailyGoal: number;
    reviewedToday: number;
  }> {
    const todayStart = startOfUtcDay(new Date());
    const [
      topicsCount,
      wordsTotal,
      wordsMastered,
      dueCount,
      withProgress,
      reviewedToday,
      user,
    ] = await Promise.all([
      prisma.topic.count({ where: { userId } }),
      prisma.vocabulary.count({ where: { topic: { userId } } }),
      prisma.learningProgress.count({
        where: { userId, repetitionLevel: { gte: MASTERY_LEVEL } },
      }),
      prisma.learningProgress.count({
        where: { userId, nextReviewDate: { lte: new Date() } },
      }),
      prisma.learningProgress.count({ where: { userId } }),
      prisma.learningProgress.count({
        where: { userId, lastReviewedAt: { gte: todayStart } },
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { xp: true, currentStreak: true, longestStreak: true, dailyGoal: true },
      }),
    ]);
    // Cards never reviewed are also "due".
    const reviewsDue = dueCount + (wordsTotal - withProgress);
    return {
      wordsMastered,
      reviewsDue,
      topicsCount,
      wordsTotal,
      xp: user?.xp ?? 0,
      currentStreak: user?.currentStreak ?? 0,
      longestStreak: user?.longestStreak ?? 0,
      dailyGoal: user?.dailyGoal ?? 20,
      reviewedToday,
    };
  }

  /** Top learners ranked by XP (then streak). Flags the current user's row. */
  async getLeaderboard(userId: string): Promise<
    { id: string; name: string; xp: number; currentStreak: number; isMe: boolean }[]
  > {
    const top = await prisma.user.findMany({
      orderBy: [{ xp: "desc" }, { currentStreak: "desc" }],
      take: 20,
      select: { id: true, fullName: true, xp: true, currentStreak: true },
    });
    return top.map((u) => ({
      id: u.id,
      name: u.fullName,
      xp: u.xp,
      currentStreak: u.currentStreak,
      isMe: u.id === userId,
    }));
  }

  /** Update learning preferences (currently just the daily review goal). */
  async updatePreferences(
    userId: string,
    patch: { dailyGoal?: number },
  ): Promise<{ dailyGoal: number }> {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(patch.dailyGoal !== undefined ? { dailyGoal: patch.dailyGoal } : {}),
      },
      select: { dailyGoal: true },
    });
    return { dailyGoal: user.dailyGoal };
  }

  /**
   * Keep the daily streak alive and grant XP. Streak rules (day-granular, UTC):
   * same day → unchanged; consecutive day → +1; any gap → reset to 1.
   */
  private async awardActivity(userId: string, xpGain: number): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { currentStreak: true, longestStreak: true, lastActiveDate: true },
    });
    if (!user) return;

    const today = startOfUtcDay(new Date());
    let streak: number;
    if (!user.lastActiveDate) {
      streak = 1;
    } else {
      const diffDays = Math.round(
        (today.getTime() - startOfUtcDay(user.lastActiveDate).getTime()) / 86_400_000,
      );
      if (diffDays <= 0) streak = user.currentStreak || 1; // already active today
      else if (diffDays === 1) streak = user.currentStreak + 1;
      else streak = 1; // missed at least a day
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        xp: { increment: xpGain },
        currentStreak: streak,
        longestStreak: Math.max(user.longestStreak, streak),
        lastActiveDate: today,
      },
    });
  }

  async updateVocabulary(
    userId: string,
    vocabularyId: string,
    patch: UpdateVocabularyInput,
  ): Promise<Vocabulary> {
    await this.assertVocabOwner(userId, vocabularyId);
    const vocab = await prisma.vocabulary.update({
      where: { id: vocabularyId },
      data: {
        ...(patch.word !== undefined ? { word: patch.word } : {}),
        ...(patch.ipa !== undefined ? { ipa: patch.ipa } : {}),
        ...(patch.vietnameseMeaning !== undefined
          ? { vietnameseMeaning: patch.vietnameseMeaning }
          : {}),
        ...(patch.exampleSentence !== undefined
          ? { exampleSentence: patch.exampleSentence }
          : {}),
        ...(patch.isFavorite !== undefined ? { isFavorite: patch.isFavorite } : {}),
      },
    });
    // Keep the generated flashcard in sync.
    await prisma.flashcard.updateMany({
      where: { vocabularyId },
      data: {
        frontContent: vocab.word,
        backContent: `${vocab.vietnameseMeaning}\n\n${vocab.exampleSentence}`,
      },
    });
    return vocab;
  }

  async deleteVocabulary(userId: string, vocabularyId: string): Promise<{ id: string }> {
    await this.assertVocabOwner(userId, vocabularyId);
    await prisma.vocabulary.delete({ where: { id: vocabularyId } });
    return { id: vocabularyId };
  }

  /** Persist an SM-2 review. Intervals follow Day 1 → 3 → 7 → 15 → 30. */
  async recordReview(
    userId: string,
    vocabularyId: string,
    rating: 1 | 2 | 3,
  ): Promise<{ nextReviewDate: Date; repetitionLevel: number }> {
    await this.assertVocabOwner(userId, vocabularyId);
    const current = await prisma.learningProgress.findUnique({
      where: { userId_vocabularyId: { userId, vocabularyId } },
    });
    const prevLevel = current?.repetitionLevel ?? 0;
    let prevEase = current?.easeFactor ?? 2.5;

    let level: number;
    if (rating === 1) {
      level = 0;
      prevEase = Math.max(1.3, prevEase - 0.2);
    } else {
      level = Math.min(prevLevel + 1, SM2_INTERVALS.length - 1);
      if (rating === 3) prevEase += 0.15;
    }
    const intervalDays = SM2_INTERVALS[level] ?? 1;
    const nextReviewDate = new Date(Date.now() + intervalDays * 86_400_000);

    const saved = await prisma.learningProgress.upsert({
      where: { userId_vocabularyId: { userId, vocabularyId } },
      create: {
        userId,
        vocabularyId,
        repetitionLevel: level,
        easeFactor: prevEase,
        intervalDays,
        nextReviewDate,
      },
      update: {
        repetitionLevel: level,
        easeFactor: prevEase,
        intervalDays,
        nextReviewDate,
        lastReviewedAt: new Date(),
      },
    });
    // Each review keeps the daily streak alive and earns XP.
    await this.awardActivity(userId, 10);
    return { nextReviewDate: saved.nextReviewDate, repetitionLevel: saved.repetitionLevel };
  }

  /** Persist a completed quiz result. */
  async recordQuiz(
    userId: string,
    input: { topicId?: string; score: number; totalQuestions: number },
  ): Promise<{ id: string }> {
    let topicId = input.topicId;
    if (topicId) {
      await this.assertTopicOwner(userId, topicId);
    } else {
      const latest = await prisma.topic.findFirst({
        where: { userId },
        orderBy: { createdAt: "desc" },
      });
      if (!latest) {
        throw new ForbiddenException("No topic to attach the quiz to");
      }
      topicId = latest.id;
    }
    const quiz = await prisma.quiz.create({
      data: { userId, topicId, score: input.score, totalQuestions: input.totalQuestions },
    });
    // Reward XP for each correct answer + keep the streak alive.
    await this.awardActivity(userId, input.score * 5);
    return { id: quiz.id };
  }

  /** topicId -> count of vocab the user has mastered (repetitionLevel >= threshold). */
  private async masteredCountByTopic(userId: string): Promise<Map<string, number>> {
    const rows = await prisma.learningProgress.findMany({
      where: { userId, repetitionLevel: { gte: MASTERY_LEVEL } },
      select: { vocabulary: { select: { topicId: true } } },
    });
    const map = new Map<string, number>();
    for (const r of rows) {
      const tid = r.vocabulary.topicId;
      map.set(tid, (map.get(tid) ?? 0) + 1);
    }
    return map;
  }

  private async assertVocabOwner(userId: string, vocabularyId: string): Promise<void> {
    const vocab = await prisma.vocabulary.findUnique({
      where: { id: vocabularyId },
      select: { topic: { select: { userId: true } } },
    });
    if (!vocab || vocab.topic.userId !== userId) {
      throw new ForbiddenException("Vocabulary not found");
    }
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

  /** Vocabulary extracted from a single uploaded file, in extraction order. */
  async listVocabulariesByFile(userId: string, fileId: string): Promise<Vocabulary[]> {
    return prisma.vocabulary.findMany({
      where: { fileId, topic: { userId } },
      orderBy: { createdAt: "asc" },
    });
  }

  /** All vocab the user has starred, across every topic. */
  async listFavorites(userId: string): Promise<Vocabulary[]> {
    return prisma.vocabulary.findMany({
      where: { isFavorite: true, topic: { userId } },
      orderBy: { createdAt: "desc" },
    });
  }

  /** Search the user's vocab by word or meaning (uses the `word` index). */
  async searchVocabularies(
    userId: string,
    query: string,
  ): Promise<(Vocabulary & { topicTitle: string })[]> {
    const q = query.trim();
    if (!q) return [];
    const rows = await prisma.vocabulary.findMany({
      where: {
        topic: { userId },
        OR: [
          { word: { contains: q, mode: "insensitive" } },
          { vietnameseMeaning: { contains: q, mode: "insensitive" } },
        ],
      },
      orderBy: { word: "asc" },
      take: 50,
      include: { topic: { select: { title: true } } },
    });
    return rows.map(({ topic, ...v }) => ({ ...v, topicTitle: topic.title }));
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
