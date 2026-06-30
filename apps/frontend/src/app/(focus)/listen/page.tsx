"use client";

import { Check, RotateCcw, Volume2, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useT } from "@/i18n/client";
import { useStudyDeck } from "@/lib/api";
import { cn } from "@/lib/utils";

function words(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** % of the sentence's words present in the typed answer (order-insensitive). */
function score(correct: string, typed: string): number {
  const cw = words(correct);
  if (cw.length === 0) return 0;
  const tw = new Set(words(typed));
  const matched = cw.filter((w) => tw.has(w)).length;
  return Math.round((matched / cw.length) * 100);
}

export default function ListenPage() {
  const t = useT();
  const { data: deck = [], isLoading } = useStudyDeck();
  // Only cards with a usable example sentence make good dictation prompts.
  const items = useMemo(
    () => deck.filter((c) => c.exampleSentence.trim().split(/\s+/).length >= 3),
    [deck],
  );

  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(false);
  const [total, setTotal] = useState(0); // accumulated score

  const card = items[index];
  const sentence = card?.exampleSentence ?? "";
  const result = revealed ? score(sentence, typed) : 0;

  const speak = useCallback(
    (text: string) => {
      if (typeof window === "undefined" || !window.speechSynthesis) return;
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "en-US";
      utter.rate = 0.9;
      window.speechSynthesis.speak(utter);
    },
    [],
  );

  // Auto-play each new sentence once it appears.
  useEffect(() => {
    if (card && !revealed) speak(sentence);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, card]);

  function check() {
    if (revealed || !typed.trim() || !card) return;
    setRevealed(true);
    setTotal((s) => s + score(sentence, typed));
  }

  function next() {
    if (index + 1 >= items.length) {
      setDone(true);
      return;
    }
    setIndex((i) => i + 1);
    setTyped("");
    setRevealed(false);
  }

  function restart() {
    setIndex(0);
    setTyped("");
    setRevealed(false);
    setDone(false);
    setTotal(0);
  }

  const exit = (
    <Link
      href="/dashboard"
      aria-label={t("listen.exit")}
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

  if (items.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        <p className="max-w-xs text-sm text-muted">{t("listen.empty")}</p>
        <Button asChild>
          <Link href="/upload">{t("dashboard.uploadFile")}</Link>
        </Button>
      </div>
    );
  }

  if (done || !card) {
    const avg = items.length ? Math.round(total / items.length) : 0;
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        <div className="grid size-20 place-items-center rounded-full bg-accent-gradient text-accent-foreground">
          <Check className="size-10" />
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">{t("listen.complete")}</h1>
          <p className="text-sm text-muted">{t("listen.avgScore", { score: avg })}</p>
        </div>
        <div className="flex w-full max-w-xs flex-col gap-3">
          <Button variant="outline" onClick={restart}>
            <RotateCcw className="size-4" />
            {t("listen.again")}
          </Button>
          <Button asChild>
            <Link href="/dashboard">{t("study.backToDashboard")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  const typedSet = new Set(words(typed));

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
      <header className="flex h-16 items-center justify-between px-5">
        <Logo size="sm" />
        {exit}
      </header>

      <div className="space-y-2 px-5 pb-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-muted">{t("listen.title")}</span>
          <span className="text-muted-foreground">
            {t("study.cardOf", { n: index + 1, total: items.length })}
          </span>
        </div>
        <Progress value={((index + 1) / items.length) * 100} tone="brand" />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-5 py-6">
        <button
          type="button"
          onClick={() => speak(sentence)}
          aria-label={t("listen.replay")}
          className="grid size-24 place-items-center rounded-full bg-brand-gradient text-white shadow-lg shadow-primary/30 transition-transform hover:scale-105"
        >
          <Volume2 className="size-10" />
        </button>
        <p className="text-sm text-muted">{t("listen.tapToReplay")}</p>

        <div className="w-full space-y-3">
          <Input
            autoFocus
            value={typed}
            disabled={revealed}
            placeholder={t("listen.placeholder")}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") (revealed ? next() : check());
            }}
          />

          {revealed ? (
            <div className="animate-fade-up space-y-3">
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    "text-sm font-bold",
                    result >= 80
                      ? "text-accent"
                      : result >= 50
                        ? "text-primary-light"
                        : "text-danger",
                  )}
                >
                  {t("listen.scored", { score: result })}
                </span>
              </div>
              <p className="rounded-xl border-l-2 border-accent/60 bg-[oklch(0_0_0_/_4%)] px-3 py-2 text-sm leading-relaxed">
                {sentence.split(/(\s+)/).map((tok, i) => {
                  if (/^\s+$/.test(tok)) return tok;
                  const hit = typedSet.has(
                    tok.toLowerCase().replace(/[^a-z0-9']/g, ""),
                  );
                  return (
                    <span
                      key={i}
                      className={cn(
                        hit ? "text-accent" : "font-semibold text-danger",
                      )}
                    >
                      {tok}
                    </span>
                  );
                })}
              </p>
            </div>
          ) : null}

          {revealed ? (
            <Button className="w-full" onClick={next}>
              {index + 1 >= items.length ? t("listen.finish") : t("listen.next")}
            </Button>
          ) : (
            <Button
              className="w-full"
              disabled={!typed.trim()}
              onClick={check}
            >
              {t("listen.check")}
            </Button>
          )}
        </div>
      </div>
      <div className="h-[max(1rem,env(safe-area-inset-bottom))]" />
    </div>
  );
}
