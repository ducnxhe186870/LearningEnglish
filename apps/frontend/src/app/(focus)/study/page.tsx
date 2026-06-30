"use client";

import { Check, RotateCcw, Volume2, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Logo } from "@/components/brand/logo";
import { PronunciationButton } from "@/components/feature/pronunciation-button";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useT } from "@/i18n/client";
import { queryKeys, recordReviewApi, useStudyDeck } from "@/lib/api";
import { cn } from "@/lib/utils";

const RATINGS = [
  { key: 1 as const, labelKey: "study.hard", tone: "danger" as const },
  { key: 2 as const, labelKey: "study.good", tone: "brand" as const },
  { key: 3 as const, labelKey: "study.easy", tone: "accent" as const },
];

export default function StudyPage() {
  const t = useT();
  const queryClient = useQueryClient();
  const { data: deck = [], isLoading } = useStudyDeck();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(false);
  const reviewedRef = useRef(false);

  const card = deck[index];

  // Reviews update SM-2 progress server-side; refresh the dashboard stats,
  // topic mastery, and activity once the user leaves so they don't see stale
  // numbers. studyDeck is intentionally not invalidated mid-session.
  useEffect(() => {
    return () => {
      if (!reviewedRef.current) return;
      void queryClient.invalidateQueries({ queryKey: queryKeys.stats });
      void queryClient.invalidateQueries({ queryKey: queryKeys.topics });
      void queryClient.invalidateQueries({ queryKey: queryKeys.activity });
      void queryClient.invalidateQueries({ queryKey: queryKeys.studyDeck });
    };
  }, [queryClient]);

  const advance = useCallback(() => {
    setIndex((i) => {
      if (i + 1 >= deck.length) {
        setDone(true);
        return i;
      }
      setFlipped(false);
      return i + 1;
    });
  }, [deck.length]);

  const rate = useCallback(
    (rating: 1 | 2 | 3) => {
      if (card) {
        reviewedRef.current = true;
        void recordReviewApi(card.id, rating).catch(() => undefined);
      }
      advance();
    },
    [card, advance],
  );

  function restart() {
    setIndex(0);
    setFlipped(false);
    setDone(false);
  }

  const speak = useCallback(() => {
    if (!card || typeof window === "undefined" || !window.speechSynthesis) return;
    const utter = new SpeechSynthesisUtterance(card.word);
    utter.lang = "en-US";
    window.speechSynthesis.speak(utter);
  }, [card]);

  useEffect(() => {
    if (done) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        if (!flipped) setFlipped(true);
        return;
      }
      if (flipped && (e.key === "1" || e.key === "2" || e.key === "3")) {
        e.preventDefault();
        rate(Number(e.key) as 1 | 2 | 3);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipped, done, rate]);

  const exit = (
    <Link
      href="/dashboard"
      aria-label={t("study.exit")}
      className="grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-[oklch(0_0_0_/_8%)] hover:text-foreground"
    >
      <X className="size-5" />
    </Link>
  );

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
      </div>
    );
  }

  if (deck.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        <p className="max-w-xs text-sm text-muted">{t("dashboard.emptyTopics")}</p>
        <Button asChild>
          <Link href="/upload">{t("dashboard.uploadFile")}</Link>
        </Button>
      </div>
    );
  }

  if (done || !card) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        <div className="grid size-20 place-items-center rounded-full bg-accent-gradient text-accent-foreground">
          <Check className="size-10" />
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">{t("study.complete")}</h1>
          <p className="text-sm text-muted">
            {t("study.reviewed", { count: deck.length })}
          </p>
        </div>
        <div className="flex w-full max-w-xs flex-col gap-3">
          <Button variant="outline" onClick={restart}>
            <RotateCcw className="size-4" />
            {t("study.studyAgain")}
          </Button>
          <Button asChild>
            <Link href="/dashboard">{t("study.backToDashboard")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
      <header className="flex h-16 items-center justify-between px-5">
        <Logo size="sm" />
        {exit}
      </header>

      <div className="space-y-2 px-5 pb-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-muted">{t("study.coreSet")}</span>
          <span className="text-muted-foreground">
            {t("study.cardOf", { n: index + 1, total: deck.length })}
          </span>
        </div>
        <Progress value={((index + 1) / deck.length) * 100} tone="brand" />
      </div>

      <div className="flex flex-1 items-center justify-center px-5 py-6">
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="perspective-1000 aspect-[3/4] w-full max-w-sm focus:outline-none"
          aria-label="Flip card"
        >
          <div
            className={cn(
              "preserve-3d relative size-full transition-transform duration-500 [transition-timing-function:var(--ease-spring)]",
              flipped && "rotate-y-180",
            )}
          >
            <div className="backface-hidden glass card-shadow absolute inset-0 flex flex-col items-center justify-center rounded-[2rem] p-8 text-center">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary-light">
                {card.partOfSpeech}
              </span>
              <h2 className="mt-6 text-4xl font-extrabold tracking-tight">
                {card.word}
              </h2>
              <span className="absolute bottom-8 text-sm text-muted-foreground">
                {t("study.tapToReveal")}
              </span>
            </div>

            <div className="backface-hidden rotate-y-180 glass card-shadow absolute inset-0 flex flex-col justify-center gap-4 rounded-[2rem] p-7 text-left">
              <div className="flex items-center gap-3">
                <h2 className="text-2xl font-bold">{card.word}</h2>
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    speak();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.stopPropagation();
                      speak();
                    }
                  }}
                  aria-label={t("topic.pronounce", { word: card.word })}
                  className="grid size-8 cursor-pointer place-items-center rounded-full text-muted hover:bg-[oklch(0_0_0_/_8%)] hover:text-foreground"
                >
                  <Volume2 className="size-4" />
                </span>
              </div>
              <p className="font-mono text-sm text-muted">{card.ipa}</p>
              <p className="text-sm leading-relaxed text-foreground/90">
                {card.vietnameseMeaning}
              </p>
              <p className="rounded-xl border-l-2 border-accent/60 bg-[oklch(0_0_0_/_4%)] px-3 py-2 text-sm italic text-muted">
                {card.exampleSentence}
              </p>
            </div>
          </div>
        </button>
      </div>

      <div className="space-y-3 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {flipped ? (
          <>
            {card ? (
              <PronunciationButton target={card.word} className="pb-1" />
            ) : null}
            <div className="grid grid-cols-3 gap-3">
              {RATINGS.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => rate(r.key)}
                  className={cn(
                    "flex h-12 items-center justify-center gap-2 rounded-[--radius-field] border text-sm font-semibold transition-colors",
                    r.tone === "danger" &&
                      "border-danger/30 bg-danger/10 text-danger hover:bg-danger/20",
                    r.tone === "brand" &&
                      "border-primary/30 bg-primary/10 text-primary-light hover:bg-primary/20",
                    r.tone === "accent" &&
                      "border-accent/30 bg-accent/10 text-accent hover:bg-accent/20",
                  )}
                >
                  <Kbd>{r.key}</Kbd>
                  {t(r.labelKey)}
                </button>
              ))}
            </div>
            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
              <Kbd>1</Kbd> {t("study.hard")} · <Kbd>2</Kbd> {t("study.good")} ·{" "}
              <Kbd>3</Kbd> {t("study.easy")}
            </p>
          </>
        ) : (
          <>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => setFlipped(true)}
            >
              {t("study.showAnswer")}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              {t("study.pressSpace")}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-grid min-w-5 place-items-center rounded border border-card-border bg-[oklch(0_0_0_/_8%)] px-1 py-0.5 font-mono text-[10px] font-semibold text-muted">
      {children}
    </kbd>
  );
}
