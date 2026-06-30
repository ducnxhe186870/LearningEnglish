import type { QuizKind, QuizOption } from "./quiz.types";

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Build a 4-option multiple-choice block from a correct label + distractors.
 * Empty/duplicate distractors are dropped; ids are assigned a/b/c/d after a shuffle.
 */
export function mcq(
  correct: string,
  distractors: string[],
): { options: QuizOption[]; correctOptionId: string } {
  const seen = new Set([correct.toLowerCase()]);
  const clean: string[] = [];
  for (const d of distractors) {
    const key = d.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    clean.push(d.trim());
    if (clean.length === 3) break;
  }
  const options = shuffle([correct, ...clean]).map((label, idx) => ({
    id: String.fromCharCode(97 + idx),
    label,
  }));
  const correctOptionId = options.find((o) => o.label === correct)?.id ?? "a";
  return { options, correctOptionId };
}

const KIND_SET = new Set<QuizKind>([
  "fill-blank",
  "word-to-meaning",
  "meaning-to-word",
  "listening",
  "spelling",
]);

export function coerceKind(value: string, fallback: QuizKind): QuizKind {
  return KIND_SET.has(value as QuizKind) ? (value as QuizKind) : fallback;
}
