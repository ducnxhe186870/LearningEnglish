"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Download, Heart } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { TopBar } from "@/components/nav/top-bar";
import { WordCard } from "@/components/feature/word-card";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";
import { queryKeys, toggleFavoriteApi, useFavorites } from "@/lib/api";
import { exportVocabAnki, exportVocabCsv } from "@/lib/export";
import type { VocabularyCard } from "@/lib/types";

export default function FavoritesPage() {
  const t = useT();
  const qc = useQueryClient();
  const { data = [], isLoading } = useFavorites();
  const [words, setWords] = useState<VocabularyCard[]>([]);

  // Mirror the fetched list into local state so we can remove rows optimistically.
  useEffect(() => {
    setWords(data);
  }, [data]);

  function unfavorite(word: VocabularyCard) {
    const prev = words;
    setWords((w) => w.filter((x) => x.id !== word.id)); // optimistic remove
    toggleFavoriteApi(word.id, false)
      .then(() => {
        void qc.invalidateQueries({ queryKey: queryKeys.favorites });
        void qc.invalidateQueries({ queryKey: queryKeys.topics });
      })
      .catch(() => setWords(prev)); // revert on failure
  }

  return (
    <>
      <TopBar />
      <div className="space-y-5 px-5 pt-2 lg:px-8 lg:pt-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight lg:text-3xl">
              <Heart className="size-6 fill-danger text-danger" />
              {t("favorites.title")}
            </h1>
            <p className="mt-1 text-sm text-muted">
              {t("favorites.summary", { count: words.length })}
            </p>
          </div>
          {words.length > 0 ? (
            <div className="flex shrink-0 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportVocabCsv(words, "favorites.csv")}
              >
                <Download className="size-4" />
                {t("favorites.exportCsv")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportVocabAnki(words, "favorites-anki.txt")}
              >
                {t("favorites.exportAnki")}
              </Button>
            </div>
          ) : null}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-[--radius-card] border border-card-border bg-[oklch(0_0_0_/_3%)]"
              />
            ))}
          </div>
        ) : words.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-[--radius-card] border border-dashed border-card-border py-14 text-center">
            <Heart className="size-8 text-muted-foreground" />
            <p className="max-w-xs text-sm text-muted">
              {t("favorites.empty")}
            </p>
            <Button asChild size="sm">
              <Link href="/vocab">{t("favorites.browse")}</Link>
            </Button>
          </div>
        ) : (
          <div className="reveal-stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {words.map((word) => (
              <WordCard
                key={word.id}
                word={word}
                onToggleFavorite={unfavorite}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
