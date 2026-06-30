"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { TopBar } from "@/components/nav/top-bar";
import { WordCard } from "@/components/feature/word-card";
import { Input } from "@/components/ui/input";
import { useT } from "@/i18n/client";
import { useVocabSearch } from "@/lib/api";

export default function SearchPage() {
  const t = useT();
  const [query, setQuery] = useState("");
  const { data = [], isFetching } = useVocabSearch(query);

  // Seed from the `?q=` handed over by the global search in the top bar.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setQuery(q);
  }, []);

  const trimmed = query.trim();

  return (
    <>
      <TopBar />
      <div className="space-y-5 px-5 pt-2 lg:px-8 lg:pt-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight lg:text-3xl">
            {t("search.title")}
          </h1>
          <p className="mt-1 text-sm text-muted">{t("search.subtitle")}</p>
        </div>

        <Input
          autoFocus
          placeholder={t("search.placeholder")}
          icon={<Search />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        {trimmed.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">
            {t("search.prompt")}
          </p>
        ) : isFetching ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-[--radius-card] border border-card-border bg-[oklch(0_0_0_/_3%)]"
              />
            ))}
          </div>
        ) : data.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">
            {t("search.noResults", { query: trimmed })}
          </p>
        ) : (
          <>
            <p className="text-xs font-medium text-muted-foreground">
              {t("search.results", { count: data.length })}
            </p>
            <div className="reveal-stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {data.map((word) => (
                <div key={word.id} className="space-y-1">
                  <WordCard word={word} />
                  <Link
                    href={`/vocab/${word.topicId}`}
                    className="ml-1 text-[11px] font-medium text-primary-light hover:underline"
                  >
                    {word.topicTitle}
                  </Link>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
