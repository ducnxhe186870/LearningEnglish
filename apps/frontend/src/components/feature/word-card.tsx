"use client";

import { Heart, Lightbulb, Pencil, Trash2, Volume2 } from "lucide-react";
import { ActionMenu } from "@/components/ui/action-menu";
import { CefrBadge, PosBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { VocabularyCard } from "@/lib/types";

interface WordCardProps {
  word: VocabularyCard;
  onEdit?: (word: VocabularyCard) => void;
  onDelete?: (word: VocabularyCard) => void;
  onToggleFavorite?: (word: VocabularyCard) => void;
}

/** Detailed vocabulary entry: word, IPA, POS, CEFR, meaning, and example. */
export function WordCard({
  word,
  onEdit,
  onDelete,
  onToggleFavorite,
}: WordCardProps) {
  const t = useT();
  function speak() {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const utter = new SpeechSynthesisUtterance(word.word);
    utter.lang = "en-US";
    window.speechSynthesis.speak(utter);
  }

  return (
    <Card className="hover-lift gradient-ring space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <h3 className="text-xl font-bold">{word.word}</h3>
          <PosBadge pos={word.partOfSpeech} />
        </div>
        <div className="flex items-center">
          <button
            type="button"
            onClick={speak}
            aria-label={t("topic.pronounce", { word: word.word })}
            className="grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-[oklch(0_0_0_/_8%)] hover:text-foreground"
          >
            <Volume2 className="size-4" />
          </button>
          {onToggleFavorite ? (
            <button
              type="button"
              onClick={() => onToggleFavorite(word)}
              aria-pressed={word.isFavorite}
              aria-label={t(
                word.isFavorite ? "topic.unfavorite" : "topic.favorite",
                { word: word.word },
              )}
              className={cn(
                "grid size-8 place-items-center rounded-full transition-colors hover:bg-[oklch(0_0_0_/_8%)]",
                word.isFavorite
                  ? "text-danger"
                  : "text-muted hover:text-foreground",
              )}
            >
              <Heart
                className={cn("size-4", word.isFavorite && "fill-current")}
              />
            </button>
          ) : null}
          {onEdit || onDelete ? (
            <ActionMenu
              label={`Actions for ${word.word}`}
              items={[
                ...(onEdit
                  ? [
                      {
                        label: t("topic.edit"),
                        icon: Pencil,
                        onSelect: () => onEdit(word),
                      },
                    ]
                  : []),
                ...(onDelete
                  ? [
                      {
                        label: t("topic.delete"),
                        icon: Trash2,
                        destructive: true,
                        onSelect: () => onDelete(word),
                      },
                    ]
                  : []),
              ]}
            />
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="font-mono text-sm text-muted">{word.ipa}</span>
        <CefrBadge level={word.cefrLevel} />
      </div>

      <p className="text-sm leading-relaxed text-foreground/90">
        {word.vietnameseMeaning}
      </p>

      <p className="rounded-xl border-l-2 border-primary/50 bg-[oklch(0_0_0_/_4%)] px-3 py-2 text-sm italic text-muted">
        {word.exampleSentence}
      </p>

      {word.grammarTip ? (
        <div className="flex gap-2 rounded-xl border border-accent/25 bg-accent/5 px-3 py-2">
          <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-accent" />
          <p className="text-xs leading-relaxed text-foreground/80">
            {word.grammarTip}
          </p>
        </div>
      ) : null}
    </Card>
  );
}
