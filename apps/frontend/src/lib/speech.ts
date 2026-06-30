/**
 * Thin, typed wrapper around the browser Web Speech API (SpeechRecognition),
 * plus a similarity-based pronunciation scorer. Fully client-side and free —
 * no audio ever leaves the device.
 */

export interface SpeechAlternative {
  transcript: string;
  confidence: number;
}
interface SpeechResult {
  readonly length: number;
  isFinal: boolean;
  [index: number]: SpeechAlternative;
}
interface SpeechResultList {
  readonly length: number;
  [index: number]: SpeechResult;
}
export interface SpeechRecognitionEventLike {
  results: SpeechResultList;
}
export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

/** Create a configured recognizer, or null when the browser lacks support. */
export function createRecognition(): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = "en-US";
  rec.interimResults = false;
  rec.maxAlternatives = 5;
  rec.continuous = false;
  return rec;
}

export function isSpeechSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition);
}

/** Pull every alternative transcript out of a recognition event. */
export function collectAlternatives(event: SpeechRecognitionEventLike): string[] {
  const out: string[] = [];
  const result = event.results[0];
  if (!result) return out;
  for (let i = 0; i < result.length; i++) {
    const alt = result[i];
    if (alt?.transcript) out.push(alt.transcript);
  }
  return out;
}

const normalize = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, "");

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  let curr = new Array<number>(n + 1).fill(0);
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1]! + 1, prev[j]! + 1, prev[j - 1]! + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n]!;
}

/**
 * Best 0–100 match between the target word and any recognized alternative.
 * Returns the score plus the transcript that scored best (for feedback).
 */
export function pronunciationScore(
  target: string,
  alternatives: string[],
): { score: number; heard: string } {
  const t = normalize(target);
  if (!t || alternatives.length === 0) return { score: 0, heard: alternatives[0] ?? "" };
  let best = 0;
  let heard = alternatives[0] ?? "";
  for (const alt of alternatives) {
    const a = normalize(alt);
    if (!a) continue;
    const sim = 1 - levenshtein(t, a) / Math.max(t.length, a.length);
    if (sim > best) {
      best = sim;
      heard = alt;
    }
  }
  return { score: Math.round(Math.max(0, best) * 100), heard };
}
