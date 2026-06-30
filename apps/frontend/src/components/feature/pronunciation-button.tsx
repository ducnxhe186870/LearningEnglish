"use client";

import { Check, Mic, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

// Minimal typings for the Web Speech API (not in the default TS DOM lib).
interface SpeechRecognitionResultLike {
  0: { transcript: string };
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z\s']/g, "");
}

type Status = "idle" | "listening" | "correct" | "close" | "wrong";

/**
 * Mic button that records one utterance and scores it against `target` using
 * the browser's SpeechRecognition. Renders nothing if the API is unavailable
 * (e.g. Firefox / non-secure context), so callers can drop it in safely.
 */
export function PronunciationButton({
  target,
  className,
}: {
  target: string;
  className?: string;
}) {
  const t = useT();
  const [supported, setSupported] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [heard, setHeard] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    setSupported(getRecognitionCtor() !== null);
    return () => recognitionRef.current?.stop();
  }, []);

  const listen = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor || status === "listening") return;
    const recognition = new Ctor();
    recognitionRef.current = recognition;
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setHeard("");
    setStatus("listening");

    recognition.onresult = (e) => {
      const said = e.results[0]?.[0]?.transcript ?? "";
      setHeard(said);
      const a = normalize(said);
      const b = normalize(target);
      if (a === b) setStatus("correct");
      else if (a.includes(b) || b.includes(a)) setStatus("close");
      else setStatus("wrong");
    };
    recognition.onerror = () => setStatus("idle");
    recognition.onend = () =>
      setStatus((s) => (s === "listening" ? "idle" : s));
    recognition.start();
  }, [status, target]);

  if (!supported) return null;

  const tone =
    status === "correct"
      ? "border-accent/50 bg-accent/10 text-accent"
      : status === "close"
        ? "border-primary/50 bg-primary/10 text-primary-light"
        : status === "wrong"
          ? "border-danger/50 bg-danger/10 text-danger"
          : "border-card-border text-muted hover:text-foreground";

  return (
    <div className={cn("flex flex-col items-center gap-1.5", className)}>
      <button
        type="button"
        onClick={listen}
        aria-label={t("pron.practice")}
        className={cn(
          "flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
          tone,
          status === "listening" && "animate-pulse border-primary/60 text-primary-light",
        )}
      >
        {status === "correct" ? (
          <Check className="size-4" />
        ) : status === "wrong" ? (
          <X className="size-4" />
        ) : (
          <Mic className="size-4" />
        )}
        {status === "listening" ? t("pron.listening") : t("pron.practice")}
      </button>
      {status === "correct" ? (
        <span className="text-xs font-medium text-accent">{t("pron.correct")}</span>
      ) : status === "close" ? (
        <span className="text-xs text-primary-light">
          {t("pron.close", { heard })}
        </span>
      ) : status === "wrong" ? (
        <span className="text-xs text-danger">{t("pron.wrong", { heard })}</span>
      ) : null}
    </div>
  );
}
