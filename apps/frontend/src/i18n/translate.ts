import type { Locale } from "./config";
import { dictionaries, type Messages } from "./messages";

type Vars = Record<string, string | number>;
export type TranslateFn = (path: string, vars?: Vars) => string;

function interpolate(str: string, vars?: Vars): string {
  if (!vars) return str;
  return str.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in vars ? String(vars[key]) : `{${key}}`,
  );
}

/** Resolve a dot-path (e.g. "dashboard.startReview") to its string. */
function lookup(messages: Messages, path: string): string {
  const value = path
    .split(".")
    .reduce<unknown>(
      (acc, key) =>
        acc && typeof acc === "object"
          ? (acc as Record<string, unknown>)[key]
          : undefined,
      messages,
    );
  return typeof value === "string" ? value : path;
}

/** Build a translator bound to a locale. Safe to use on server and client. */
export function createTranslator(locale: Locale): TranslateFn {
  const messages = dictionaries[locale];
  return (path, vars) => interpolate(lookup(messages, path), vars);
}
