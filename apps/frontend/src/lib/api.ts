"use client";

import { useQuery } from "@tanstack/react-query";
import type { CefrLevel, PartOfSpeech } from "@duancanhan/types";
import { useAuthStore } from "@/store/auth-store";
import type {
  ActivityItem,
  QuizKind,
  QuizQuestion,
  Topic,
  TopicIcon,
  UploadRecord,
  VocabularyCard,
} from "./types";

/**
 * The single seam between UI and the API Gateway. Every hook fetches REAL data
 * from the gateway (JWT-protected). Study decks and quizzes are derived
 * client-side from the user's real vocabulary; only results are POSTed back.
 */
export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4010/api";

/** Authenticated fetch: attaches the Bearer token, unwraps JSON, handles 401. */
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const { accessToken } = useAuthStore.getState();
  const isForm =
    typeof FormData !== "undefined" && init?.body instanceof FormData;
  const res = await fetch(API_BASE + path, {
    ...init,
    headers: {
      ...(init?.body && !isForm ? { "Content-Type": "application/json" } : {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...init?.headers,
    },
  });
  if (res.status === 401) {
    useAuthStore.getState().logout();
    throw new Error("Unauthorized");
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const queryKeys = {
  me: ["me"] as const,
  stats: ["stats"] as const,
  topics: ["topics"] as const,
  topic: (id: string) => ["topics", id] as const,
  favorites: ["favorites"] as const,
  studyDeck: ["study-deck"] as const,
  quiz: ["quiz"] as const,
  uploads: ["uploads"] as const,
  fileVocab: (fileId: string) => ["file-vocab", fileId] as const,
  activity: ["activity"] as const,
  notifications: ["notifications"] as const,
  leaderboard: ["leaderboard"] as const,
};

// ── Backend payload shapes ─────────────────────────────────────
interface ApiTopic {
  id: string;
  title: string;
  description: string | null;
  wordCount: number;
  mastery: number;
}
interface ApiVocab {
  id: string;
  word: string;
  ipa: string;
  stress: string;
  partOfSpeech: string;
  vietnameseMeaning: string;
  exampleSentence: string;
  cefrLevel: string;
  grammarTip: string | null;
  isFavorite: boolean;
  box?: { x: number; y: number; w: number; h: number } | null;
}
interface ApiStats {
  wordsMastered: number;
  reviewsDue: number;
  topicsCount: number;
  wordsTotal: number;
  xp: number;
  currentStreak: number;
  longestStreak: number;
  dailyGoal: number;
  reviewedToday: number;
}
interface ApiUpload {
  id: string;
  fileName: string;
  fileType: string;
  status: "processing" | "done" | "failed";
  wordCount: number;
  uploadedAt: string;
}

// ── Mappers ────────────────────────────────────────────────────
const ICON_KEYWORDS: [RegExp, TopicIcon][] = [
  [/\b(ai|intelligence|machine|neural|model)\b/i, "ai"],
  [/\b(tech|computer|software|news|quantum|code|data)\b/i, "tech"],
  [/\b(bio|biology|cell|science|chemistry|physics)\b/i, "biology"],
  [/\b(travel|trip|tour|airport|hotel|restaurant)\b/i, "travel"],
  [/\b(business|market|negotiat|finance|strategy)\b/i, "business"],
];
const ICON_POOL: TopicIcon[] = ["ai", "tech", "biology", "travel", "business"];

function iconForTitle(title: string): TopicIcon {
  for (const [re, icon] of ICON_KEYWORDS) if (re.test(title)) return icon;
  let h = 0;
  for (let i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) | 0;
  return ICON_POOL[Math.abs(h) % ICON_POOL.length] ?? "ai";
}

function mapVocab(v: ApiVocab): VocabularyCard {
  return {
    id: v.id,
    word: v.word,
    ipa: v.ipa,
    stress: v.stress,
    partOfSpeech: v.partOfSpeech as PartOfSpeech,
    vietnameseMeaning: v.vietnameseMeaning,
    exampleSentence: v.exampleSentence,
    cefrLevel: v.cefrLevel as CefrLevel,
    grammarTip: v.grammarTip ?? undefined,
    isFavorite: v.isFavorite ?? false,
    box: v.box ?? undefined,
  };
}

function mapTopic(t: ApiTopic, words: VocabularyCard[] = []): Topic {
  return {
    id: t.id,
    title: t.title,
    category: t.description?.split(/[.,]/)[0]?.trim() ?? "",
    description: t.description ?? "",
    wordCount: t.wordCount,
    mastery: t.mastery,
    icon: iconForTitle(t.title),
    words,
  };
}

// ── Reads ──────────────────────────────────────────────────────
export function useMe() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: async () => {
      const u = await apiFetch<ApiMe>("/auth/me");
      return {
        name: u.fullName,
        email: u.email,
        avatarUrl: u.avatarUrl,
        emailVerified: u.emailVerified,
      };
    },
  });
}

export function useStats() {
  return useQuery({
    queryKey: queryKeys.stats,
    queryFn: () => apiFetch<ApiStats>("/stats"),
  });
}

export interface LeaderboardRow {
  id: string;
  name: string;
  xp: number;
  currentStreak: number;
  isMe: boolean;
}

export function useLeaderboard() {
  return useQuery({
    queryKey: queryKeys.leaderboard,
    queryFn: () => apiFetch<LeaderboardRow[]>("/leaderboard"),
  });
}

export function useTopics() {
  return useQuery({
    queryKey: queryKeys.topics,
    queryFn: async () => {
      const raw = await apiFetch<ApiTopic[]>("/topics");
      return raw.map((t) => mapTopic(t));
    },
  });
}

export function useTopic(id: string) {
  return useQuery({
    queryKey: queryKeys.topic(id),
    queryFn: async () => {
      const [topics, vocab] = await Promise.all([
        apiFetch<ApiTopic[]>("/topics"),
        apiFetch<ApiVocab[]>(`/topics/${id}/vocabularies`),
      ]);
      const meta = topics.find((t) => t.id === id);
      if (!meta) return null;
      return mapTopic(meta, vocab.map(mapVocab));
    },
  });
}

/** Flatten the user's real vocabulary across all topics into a study deck. */
async function fetchAllVocab(): Promise<VocabularyCard[]> {
  const topics = await apiFetch<ApiTopic[]>("/topics");
  const lists = await Promise.all(
    topics
      .filter((t) => t.wordCount > 0)
      .map((t) => apiFetch<ApiVocab[]>(`/topics/${t.id}/vocabularies`)),
  );
  return lists.flat().map(mapVocab);
}

export function useStudyDeck() {
  return useQuery({ queryKey: queryKeys.studyDeck, queryFn: fetchAllVocab });
}

export interface VocabSearchResult extends VocabularyCard {
  topicId: string;
  topicTitle: string;
}

/** Search the user's vocabulary by word or meaning. Disabled for empty queries. */
export function useVocabSearch(query: string) {
  const q = query.trim();
  return useQuery({
    queryKey: ["vocab-search", q] as const,
    enabled: q.length > 0,
    queryFn: async () => {
      const raw = await apiFetch<(ApiVocab & { topicId: string; topicTitle: string })[]>(
        `/vocabularies/search?q=${encodeURIComponent(q)}`,
      );
      return raw.map<VocabSearchResult>((v) => ({
        ...mapVocab(v),
        topicId: v.topicId,
        topicTitle: v.topicTitle,
      }));
    },
  });
}

/** Vocabulary extracted from one uploaded file (in extraction order). */
export function useFileVocab(fileId: string) {
  return useQuery({
    queryKey: queryKeys.fileVocab(fileId),
    enabled: fileId.length > 0,
    queryFn: async () => {
      const raw = await apiFetch<ApiVocab[]>(`/vocabularies/by-file/${fileId}`);
      return raw.map(mapVocab);
    },
    // The AI pipeline is async; keep refetching until words land.
    refetchInterval: (query) =>
      (query.state.data?.length ?? 0) === 0 ? 3000 : false,
  });
}

/**
 * Fetch an uploaded file as a blob and return an object URL (auth-protected, so
 * a plain `<img src>` can't reach it). The caller must `URL.revokeObjectURL`.
 */
export async function fetchUploadImageUrl(fileId: string): Promise<string> {
  const { accessToken } = useAuthStore.getState();
  const res = await fetch(`${API_BASE}/uploads/${fileId}/file`, {
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return URL.createObjectURL(await res.blob());
}

/** The user's starred vocabulary across all topics. */
export function useFavorites() {
  return useQuery({
    queryKey: queryKeys.favorites,
    queryFn: async () => {
      const raw = await apiFetch<ApiVocab[]>("/vocabularies/favorites");
      return raw.map(mapVocab);
    },
  });
}

/**
 * Fetch an AI-generated quiz from the Quiz service (smarter sentences,
 * distractors and explanations). Falls back to client-side generation from the
 * user's vocabulary if the service is unavailable or returns nothing.
 */
export function useQuiz(topicId?: string) {
  return useQuery({
    queryKey: topicId ? ([...queryKeys.quiz, topicId] as const) : queryKeys.quiz,
    queryFn: async () => {
      try {
        const ai = await apiFetch<QuizQuestion[]>(
          `/quizzes/generate${topicId ? `?topicId=${encodeURIComponent(topicId)}` : ""}`,
        );
        if (ai.length > 0) return ai;
      } catch {
        // Quiz service down / unauthorized for this route — use the local builder.
      }
      return buildQuiz(await fetchAllVocab());
    },
  });
}

export function useUploads() {
  return useQuery({
    queryKey: queryKeys.uploads,
    queryFn: async () => {
      const raw = await apiFetch<ApiUpload[]>("/uploads");
      return raw.map<UploadRecord>((u) => ({
        id: u.id,
        fileName: u.fileName,
        fileType: (["pdf", "docx", "pptx", "image"].includes(u.fileType)
          ? u.fileType
          : "pdf") as UploadRecord["fileType"],
        status: u.status,
        wordCount: u.wordCount,
      }));
    },
  });
}

export interface NotificationView {
  id: string;
  type: string;
  title: string;
  content: string;
  isRead: boolean;
  timeAgo: string;
}
interface ApiNotification {
  id: string;
  type: string;
  title: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

export function useNotifications() {
  return useQuery({
    queryKey: queryKeys.notifications,
    queryFn: async () => {
      const raw = await apiFetch<ApiNotification[]>("/notifications");
      return raw.map<NotificationView>((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        content: n.content,
        isRead: n.isRead,
        timeAgo: relativeTime(n.createdAt),
      }));
    },
    // Poll so review reminders / vocab-ready alerts appear without a reload.
    refetchInterval: 60_000,
  });
}

export function markNotificationReadApi(id: string): Promise<unknown> {
  return apiFetch<unknown>(`/notifications/${id}/read`, { method: "PATCH" });
}

export function markAllNotificationsReadApi(): Promise<unknown> {
  return apiFetch<unknown>("/notifications/read-all", { method: "POST" });
}

export function useActivity() {
  return useQuery({
    queryKey: queryKeys.activity,
    queryFn: async () => {
      const [uploads, stats] = await Promise.all([
        apiFetch<ApiUpload[]>("/uploads"),
        apiFetch<ApiStats>("/stats"),
      ]);
      const items: ActivityItem[] = [];
      if (stats.reviewsDue > 0) {
        items.push({
          id: "act-review",
          kind: "review-due",
          title: "Cần ôn tập",
          detail: `${stats.reviewsDue} thẻ đang chờ ôn tập theo lịch.`,
          timeAgo: "",
        });
      }
      for (const u of uploads.slice(0, 6)) {
        items.push({
          id: `act-${u.id}`,
          kind: "upload",
          title: u.status === "failed" ? "Tải lên thất bại" : "Đã xử lý tài liệu",
          detail:
            u.status === "failed"
              ? `${u.fileName}`
              : `'${u.fileName}' thêm ${u.wordCount} từ.`,
          timeAgo: relativeTime(u.uploadedAt),
        });
      }
      return items;
    },
  });
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3_600_000);
  if (h < 1) return "vừa xong";
  if (h < 24) return `${h}h trước`;
  return `${Math.floor(h / 24)}d trước`;
}

// ── Quiz generation from real vocab ────────────────────────────
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Build a 4-option multiple-choice block from a correct label + distractors. */
function mcq(
  correct: string,
  distractors: string[],
): { options: { id: string; label: string }[]; correctOptionId: string } {
  const options = shuffle([correct, ...distractors.slice(0, 3)]).map(
    (label, idx) => ({ id: String.fromCharCode(97 + idx), label }),
  );
  const correctOptionId = options.find((o) => o.label === correct)?.id ?? "a";
  return { options, correctOptionId };
}

const QUIZ_KINDS: QuizKind[] = [
  "fill-blank",
  "word-to-meaning",
  "meaning-to-word",
  "listening",
  "spelling",
];

/**
 * Generate a mixed-format 10-question quiz from the user's real vocabulary.
 * Rotates through fill-blank, word↔meaning matching, listening (TTS) and typed
 * spelling so practice isn't a single repetitive format.
 */
function buildQuiz(words: VocabularyCard[]): QuizQuestion[] {
  return shuffle(words)
    .slice(0, 10)
    .map((w, i) => {
      const others = words.filter((x) => x.id !== w.id);
      const wordDistractors = shuffle(others).map((x) => x.word);
      const meaningDistractors = shuffle(others).map((x) => x.vietnameseMeaning);
      const explanation = `${w.word}: ${w.vietnameseMeaning}`;
      const id = `q-${w.id}-${i}`;

      const blankRe = new RegExp(`\\b${escapeRegExp(w.word)}\\b`, "i");
      let kind = QUIZ_KINDS[i % QUIZ_KINDS.length] ?? "word-to-meaning";
      // Fall back when the example can't host a blank.
      if (kind === "fill-blank" && !blankRe.test(w.exampleSentence)) {
        kind = "word-to-meaning";
      }

      switch (kind) {
        case "fill-blank": {
          const { options, correctOptionId } = mcq(w.word, wordDistractors);
          return {
            id,
            kind,
            prompt: w.exampleSentence.replace(blankRe, "_______"),
            blankAnswer: w.word,
            options,
            correctOptionId,
            explanation,
          };
        }
        case "meaning-to-word": {
          const { options, correctOptionId } = mcq(w.word, wordDistractors);
          return {
            id,
            kind,
            prompt: w.vietnameseMeaning,
            blankAnswer: w.word,
            options,
            correctOptionId,
            explanation,
          };
        }
        case "listening": {
          const { options, correctOptionId } = mcq(w.word, wordDistractors);
          return {
            id,
            kind,
            prompt: "",
            audioWord: w.word,
            blankAnswer: w.word,
            options,
            correctOptionId,
            explanation,
          };
        }
        case "spelling": {
          return {
            id,
            kind,
            prompt: w.vietnameseMeaning,
            audioWord: w.word,
            blankAnswer: w.word,
            options: [],
            correctOptionId: "",
            explanation,
          };
        }
        case "word-to-meaning":
        default: {
          const { options, correctOptionId } = mcq(
            w.vietnameseMeaning,
            meaningDistractors,
          );
          return {
            id,
            kind: "word-to-meaning",
            prompt: w.word,
            blankAnswer: w.word,
            options,
            correctOptionId,
            explanation,
          };
        }
      }
    });
}

// ── Mutations (call then invalidate the relevant query) ────────
interface UploadResult {
  fileId: string;
  fileType: string;
  extracted: boolean;
}

export function uploadFile(file: File, topicId?: string): Promise<UploadResult> {
  const form = new FormData();
  form.append("file", file);
  if (topicId) form.append("topicId", topicId);
  return apiFetch<UploadResult>("/uploads", { method: "POST", body: form });
}

export function updateVocabularyApi(
  id: string,
  patch: {
    word?: string;
    ipa?: string;
    vietnameseMeaning?: string;
    exampleSentence?: string;
    isFavorite?: boolean;
  },
): Promise<ApiVocab> {
  return apiFetch<ApiVocab>(`/vocabularies/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

/** Star/unstar a vocab word (adds/removes it from Favorites). */
export function toggleFavoriteApi(id: string, isFavorite: boolean): Promise<ApiVocab> {
  return updateVocabularyApi(id, { isFavorite });
}

export function deleteVocabularyApi(id: string): Promise<{ id: string }> {
  return apiFetch<{ id: string }>(`/vocabularies/${id}`, { method: "DELETE" });
}

export function recordReviewApi(vocabularyId: string, rating: 1 | 2 | 3): Promise<unknown> {
  return apiFetch<unknown>("/reviews", {
    method: "POST",
    body: JSON.stringify({ vocabularyId, rating }),
  });
}

export function updatePreferencesApi(dailyGoal: number): Promise<{ dailyGoal: number }> {
  return apiFetch<{ dailyGoal: number }>("/preferences", {
    method: "PATCH",
    body: JSON.stringify({ dailyGoal }),
  });
}

export function recordQuizApi(score: number, totalQuestions: number, topicId?: string): Promise<unknown> {
  return apiFetch<unknown>("/quizzes", {
    method: "POST",
    body: JSON.stringify({ score, totalQuestions, ...(topicId ? { topicId } : {}) }),
  });
}

interface ApiMe {
  fullName: string;
  email: string;
  avatarUrl: string | null;
  emailVerified: boolean;
}

export function verifyEmailApi(token: string): Promise<unknown> {
  return apiFetch<unknown>("/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}

export function resendVerificationApi(): Promise<unknown> {
  return apiFetch<unknown>("/auth/resend-verification", { method: "POST" });
}

export function updateProfileApi(patch: {
  fullName?: string;
  avatarUrl?: string | null;
}): Promise<ApiMe> {
  return apiFetch<ApiMe>("/auth/me", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}
