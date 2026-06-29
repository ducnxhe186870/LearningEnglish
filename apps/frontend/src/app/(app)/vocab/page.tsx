"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { TopBar } from "@/components/nav/top-bar";
import { Input } from "@/components/ui/input";
import { TopicCard } from "@/components/feature/topic-card";
import { useT } from "@/i18n/client";
import { topics } from "@/lib/mock-data";

export default function VocabularyPage() {
  const t = useT();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return topics;
    return topics.filter(
      (topic) =>
        topic.title.toLowerCase().includes(q) ||
        topic.category.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <>
      <TopBar />
      <div className="space-y-5 px-5 pt-2 lg:px-8 lg:pt-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight lg:text-3xl">
            {t("vocab.title")}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {t("vocab.summary", {
              topics: topics.length,
              words: topics.reduce((n, topic) => n + topic.wordCount, 0),
            })}
          </p>
        </div>

        <Input
          placeholder={t("vocab.search")}
          icon={<Search />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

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
      </div>
    </>
  );
}
