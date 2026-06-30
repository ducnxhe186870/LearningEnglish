"use client";

import { Mic, Trophy, Volume2, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useT } from "@/i18n/client";
import { useStudyDeck } from "@/lib/api";
import {
  collectAlternatives,
  createRecognition,
  isSpeechSupported,
  pronunciationScore,
  type SpeechRecognitionLike,
} from "@/lib/speech";
import { cn } from "@/lib/utils";

const GOOD = 80;
const CLOSE = 50;

interface Scored {
  score: number;
  heard: string;
}

export default function SpeakPage() {
  const t = useT();
  const { data: deck = [], isLoading } = useStudyDeck();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [insecure, setInsecure] = useState(false);
  const [index, setIndex] = useState(0);
  const [listening, setListening] = useState(false);
  const [scored, setScored] = useState<Scored | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const total = deck.length;
  const word = deck[index];

  useEffect(() => {
    // Speech recognition only works in a secure context (localhost or https).
    setInsecure(typeof window !== "undefined" && !window.isSecureContext);
    setSupported(isSpeechSupported());
  }, []);

  // Strict cleanup: abort any in-flight recognition when leaving the screen.
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  function speak(text: string) {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-US";
    window.speechSynthesis.speak(utter);
  }

  const record = useCallback(() => {
    if (!word || listening) return;
    const rec = createRecognition();
    if (!rec) {
      setSupported(false);
      return;
    }
    setError(null);
    setScored(null);
    recognitionRef.current = rec;
    // Tracks whether a result or error already gave feedback, so `onend` can
    // surface a "didn't catch that" hint when recognition stops silently.
    let handled = false;

    rec.onresult = (event) => {
      handled = true;
      const alternatives = collectAlternatives(event);
      if (alternatives.length === 0) {
        setError(t("speak.noSpeech"));
        return;
      }
      setScored(pronunciationScore(word.word, alternatives));
    };
    rec.onerror = (event) => {
      handled = true;
      const code = event.error;
      if (code === "not-allowed" || code === "service-not-allowed") {
        setError(t("speak.micDenied"));
      } else if (code === "no-speech") {
        setError(t("speak.noSpeech"));
      } else if (code === "network") {
        setError(t("speak.network"));
      } else if (code !== "aborted") {
        setError(t("speak.recError"));
      }
    };
    rec.onend = () => {
      setListening(false);
      recognitionRef.current = null;
      // Recognition stopped without ever firing a result or error.
      if (!handled) setError(t("speak.noSpeech"));
    };

    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
      recognitionRef.current = null;
      setError(t("speak.recError"));
    }
  }, [word, listening, t]);

  const next = useCallback(() => {
    if (scored) setResults((prev) => [...prev, scored.score]);
    if (index + 1 >= total) {
      setDone(true);
      return;
    }
    setIndex((i) => i + 1);
    setScored(null);
    setError(null);
  }, [scored, index, total]);

  const exit = (
    <Link
      href="/dashboard"
      aria-label={t("speak.exit")}
      className="grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-[oklch(0_0_0_/_8%)] hover:text-foreground"
    >
      <X className="size-5" />
    </Link>
  );

  if (isLoading || supported === null) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
      </div>
    );
  }

  if (!supported || insecure) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        <Mic className="size-10 text-muted" />
        <p className="max-w-xs text-sm text-muted">
          {insecure ? t("speak.insecure") : t("speak.unsupported")}
        </p>
        <Button asChild variant="outline">
          <Link href="/dashboard">{t("speak.exit")}</Link>
        </Button>
      </div>
    );
  }

  if (total === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        <p className="max-w-xs text-sm text-muted">{t("speak.empty")}</p>
        <Button asChild>
          <Link href="/upload">{t("nav.uploadDocument")}</Link>
        </Button>
      </div>
    );
  }

  if (done || !word) {
    const avg = results.length
      ? Math.round(results.reduce((a, b) => a + b, 0) / results.length)
      : 0;
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        <div className="grid size-20 place-items-center rounded-full bg-accent-gradient text-accent-foreground">
          <Trophy className="size-10" />
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">{t("speak.complete")}</h1>
          <p className="text-sm text-muted">{t("speak.avgScore", { score: avg })}</p>
        </div>
        <div className="flex w-full max-w-xs flex-col gap-2">
          <Button
            onClick={() => {
              setIndex(0);
              setResults([]);
              setScored(null);
              setDone(false);
            }}
          >
            {t("speak.again")}
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard">{t("speak.finish")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  const tone =
    scored == null
      ? null
      : scored.score >= GOOD
        ? "good"
        : scored.score >= CLOSE
          ? "close"
          : "low";

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
      <header className="flex h-16 items-center justify-between px-5">
        <Logo size="sm" />
        {exit}
      </header>

      <div className="space-y-2 px-5 pb-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold">{t("speak.title")}</span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {index + 1}/{total}
          </span>
        </div>
        <Progress value={((index + 1) / total) * 100} />
      </div>

      <div className="flex flex-1 flex-col items-center gap-6 px-5 pt-6 text-center">
        <Card className="w-full">
          <Badge className="mb-3 bg-primary/15 text-primary-light">
            {word.partOfSpeech}
          </Badge>
          <div className="flex items-center justify-center gap-2">
            <h2 className="text-3xl font-extrabold tracking-tight">{word.word}</h2>
            <button
              type="button"
              onClick={() => speak(word.word)}
              aria-label={t("speak.playWord")}
              className="grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-[oklch(0_0_0_/_8%)] hover:text-foreground"
            >
              <Volume2 className="size-5" />
            </button>
          </div>
          {word.ipa ? <p className="mt-1 text-sm text-muted">{word.ipa}</p> : null}
          <p className="mt-2 text-sm text-muted">{word.vietnameseMeaning}</p>
        </Card>

        {scored ? (
          <div className="space-y-1">
            <p
              className={cn(
                "text-5xl font-extrabold tabular-nums",
                tone === "good"
                  ? "text-accent"
                  : tone === "close"
                    ? "text-primary-light"
                    : "text-danger",
              )}
            >
              {scored.score}%
            </p>
            <p className="text-sm font-semibold">
              {tone === "good"
                ? t("speak.great")
                : tone === "close"
                  ? t("speak.close")
                  : t("speak.keepTrying")}
            </p>
            {scored.heard ? (
              <p className="text-xs text-muted">
                {t("speak.heard")}: <span className="font-medium">“{scored.heard}”</span>
              </p>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-muted">
            {listening ? t("speak.listening") : t("speak.instruction")}
          </p>
        )}

        {error ? <p className="text-xs font-medium text-danger">{error}</p> : null}

        <button
          type="button"
          onClick={record}
          disabled={listening}
          aria-label={t("speak.tapToSpeak")}
          className={cn(
            "grid size-20 place-items-center rounded-full text-white shadow-lg transition-transform",
            listening
              ? "animate-pulse bg-danger shadow-danger/40"
              : "bg-brand-gradient shadow-primary/30 hover:scale-105",
          )}
        >
          <Mic className="size-8" />
        </button>
      </div>

      <div className="space-y-2 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
        {scored ? (
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={record}>
              {t("speak.tryAgain")}
            </Button>
            <Button className="flex-1" onClick={next}>
              {index + 1 >= total ? t("speak.finish") : t("speak.next")}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
