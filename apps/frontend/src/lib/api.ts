"use client";

import { useQuery } from "@tanstack/react-query";
import type { CefrLevel, PartOfSpeech } from "@duancanhan/types";
import { useAuthStore } from "@/store/auth-store";
import type {
  ActivityItem,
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
  studyDeck: ["study-deck"] as const,
  quiz: ["quiz"] as const,
  uploads: ["uploads"] as const,
  activity: ["activity"] as const,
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
}
interface ApiStats {
  wordsMastered: number;
  reviewsDue: number;
  topicsCount: number;
  wordsTotal: number;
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
      const u = await apiFetch<{ fullName: string; email: string }>("/auth/me");
      return { name: u.fullName, email: u.email };
    },
  });
}

export function useStats() {
  return useQuery({
    queryKey: queryKeys.stats,
    queryFn: () => apiFetch<ApiStats>("/stats"),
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

export function useQuiz() {
  return useQuery({
    queryKey: queryKeys.quiz,
    queryFn: async () => buildQuiz(await fetchAllVocab()),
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

function buildQuiz(words: VocabularyCard[]): QuizQuestion[] {
  const usable = words.filter((w) =>
    w.exampleSentence.toLowerCase().includes(w.word.toLowerCase()),
  );
  const pool = usable.length >= 4 ? usable : words;
  return shuffle(pool)
    .slice(0, 10)
    .map((w, i) => {
      const distractors = shuffle(words.filter((x) => x.id !== w.id))
        .slice(0, 3)
        .map((x) => x.word);
      const options = shuffle([w.word, ...distractors]).map((label, idx) => ({
        id: String.fromCharCode(97 + idx),
        label,
      }));
      const correct = options.find((o) => o.label === w.word)!;
      const re = new RegExp(w.word, "i");
      const prompt = re.test(w.exampleSentence)
        ? w.exampleSentence.replace(re, "_______")
        : `"${w.vietnameseMeaning}" — chọn từ đúng.`;
      return {
        id: `q-${w.id}-${i}`,
        prompt,
        blankAnswer: w.word,
        options,
        correctOptionId: correct.id,
        explanation: `${w.word}: ${w.vietnameseMeaning}`,
      };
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
  patch: { word?: string; ipa?: string; vietnameseMeaning?: string; exampleSentence?: string },
): Promise<ApiVocab> {
  return apiFetch<ApiVocab>(`/vocabularies/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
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

export function recordQuizApi(score: number, totalQuestions: number, topicId?: string): Promise<unknown> {
  return apiFetch<unknown>("/quizzes", {
    method: "POST",
    body: JSON.stringify({ score, totalQuestions, ...(topicId ? { topicId } : {}) }),
  });
}

export function updateProfileApi(fullName: string): Promise<{ fullName: string; email: string }> {
  return apiFetch<{ fullName: string; email: string }>("/auth/me", {
    method: "PATCH",
    body: JSON.stringify({ fullName }),
  });
}
