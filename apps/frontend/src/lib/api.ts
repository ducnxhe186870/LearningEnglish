"use client";

import { useQuery } from "@tanstack/react-query";
import {
  activityFeed,
  currentUser,
  getTopic,
  quizQuestions,
  recentUploads,
  studyDeck,
  topics,
} from "./mock-data";

/**
 * React Query hooks form the single seam between UI and server state.
 *
 * Today they resolve mock data; to go live, replace each `queryFn` body with a
 * `fetch(`${API_BASE}/…`)` call to the API Gateway — component code and cache
 * keys stay identical. The gateway base URL is read from the public env var.
 */
export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

const settle = <T>(data: T) => Promise.resolve(data);

export const queryKeys = {
  me: ["me"] as const,
  topics: ["topics"] as const,
  topic: (id: string) => ["topics", id] as const,
  studyDeck: ["study-deck"] as const,
  quiz: ["quiz"] as const,
  uploads: ["uploads"] as const,
  activity: ["activity"] as const,
};

export function useMe() {
  return useQuery({ queryKey: queryKeys.me, queryFn: () => settle(currentUser) });
}

export function useTopics() {
  return useQuery({ queryKey: queryKeys.topics, queryFn: () => settle(topics) });
}

export function useTopic(id: string) {
  return useQuery({
    queryKey: queryKeys.topic(id),
    queryFn: () => settle(getTopic(id) ?? null),
  });
}

export function useStudyDeck() {
  return useQuery({
    queryKey: queryKeys.studyDeck,
    queryFn: () => settle(studyDeck),
  });
}

export function useQuiz() {
  return useQuery({ queryKey: queryKeys.quiz, queryFn: () => settle(quizQuestions) });
}

export function useUploads() {
  return useQuery({
    queryKey: queryKeys.uploads,
    queryFn: () => settle(recentUploads),
  });
}

export function useActivity() {
  return useQuery({
    queryKey: queryKeys.activity,
    queryFn: () => settle(activityFeed),
  });
}
