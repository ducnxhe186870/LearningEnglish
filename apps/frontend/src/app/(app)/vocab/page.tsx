"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { TopBar } from "@/components/nav/top-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TopicCard } from "@/components/feature/topic-card";
import { useT } from "@/i18n/client";
import { useTopics } from "@/lib/api";

export default function VocabularyPage() {
  const t = useT();
  const { data: topics = [], isLoading } = useTopics();
  const [query, setQuery] = useState("");

  // Prefill from a `?q=` handed over by the global search in the top bar.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setQuery(q);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return topics;
    return topics.filter(
      (topic) =>
        topic.title.toLowerCase().includes(q) ||
        topic.category.toLowerCase().includes(q),
    );
  }, [query, topics]);

  const totalWords = topics.reduce((n, topic) => n + topic.wordCount, 0);

  return (
    <>
      <TopBar />
      <div className="space-y-5 px-5 pt-2 lg:px-8 lg:pt-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight lg:text-3xl">
            {t("vocab.title")}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {t("vocab.summary", { topics: topics.length, words: totalWords })}
          </p>
        </div>

        <Input
          placeholder={t("vocab.search")}
          icon={<Search />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        {isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-40 animate-pulse rounded-[--radius-card] border border-card-border bg-[oklch(0_0_0_/_3%)]"
              />
            ))}
          </div>
        ) : topics.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-[--radius-card] border border-dashed border-card-border py-14 text-center">
            <p className="max-w-xs text-sm text-muted">
              {t("dashboard.emptyTopics")}
            </p>
            <Button asChild size="sm">
              <Link href="/upload">{t("dashboard.uploadFile")}</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="reveal-stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((topic) => (
                <TopicCard key={topic.id} topic={topic} />
              ))}
            </div>
            {filtered.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted">
                {t("vocab.noMatch", { query })}
              </p>
            ) : null}
          </>
        )}
      </div>
    </>
  );
}
