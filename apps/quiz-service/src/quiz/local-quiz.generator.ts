import {
  type QuizKind,
  QUIZ_KINDS,
  type QuizQuestion,
  type VocabLite,
} from "./quiz.types";
import { escapeRegExp, mcq, shuffle } from "./quiz.util";

/**
 * Deterministic, no-AI quiz builder. Used as a fallback when Gemini is not
 * configured or a generation call fails, so the quiz always works offline.
 * Mirrors the format mix the frontend previously built client-side.
 */
export function generateLocalQuiz(vocab: VocabLite[], count: number): QuizQuestion[] {
  return shuffle(vocab)
    .slice(0, count)
    .map((w, i) => {
      const others = vocab.filter((x) => x.id !== w.id);
      const wordDistractors = shuffle(others).map((x) => x.word);
      const meaningDistractors = shuffle(others).map((x) => x.vietnameseMeaning);
      const explanation = `${w.word}: ${w.vietnameseMeaning}`;
      const id = `q-${w.id}-${String(i)}`;

      const blankRe = new RegExp(`\\b${escapeRegExp(w.word)}\\b`, "i");
      let kind: QuizKind = QUIZ_KINDS[i % QUIZ_KINDS.length] ?? "word-to-meaning";
      if (kind === "fill-blank" && !blankRe.test(w.exampleSentence)) {
        kind = "word-to-meaning";
      }

      switch (kind) {
        case "fill-blank": {
          const { options, correctOptionId } = mcq(w.word, wordDistractors);
          return {
            id,
            kind,
            prompt: w.exampleSentence.replace(blankRe, "_______"),
            blankAnswer: w.word,
            options,
            correctOptionId,
            explanation,
          };
        }
        case "meaning-to-word": {
          const { options, correctOptionId } = mcq(w.word, wordDistractors);
          return {
            id,
            kind,
            prompt: w.vietnameseMeaning,
            blankAnswer: w.word,
            options,
            correctOptionId,
            explanation,
          };
        }
        case "listening": {
          const { options, correctOptionId } = mcq(w.word, wordDistractors);
          return {
            id,
            kind,
            prompt: "",
            audioWord: w.word,
            blankAnswer: w.word,
            options,
            correctOptionId,
            explanation,
          };
        }
        case "spelling": {
          return {
            id,
            kind,
            prompt: w.vietnameseMeaning,
            audioWord: w.word,
            blankAnswer: w.word,
            options: [],
            correctOptionId: "",
            explanation,
          };
        }
        default: {
          const { options, correctOptionId } = mcq(
            w.vietnameseMeaning,
            meaningDistractors,
          );
          return {
            id,
            kind: "word-to-meaning",
            prompt: w.word,
            blankAnswer: w.word,
            options,
            correctOptionId,
            explanation,
          };
        }
      }
    });
}
