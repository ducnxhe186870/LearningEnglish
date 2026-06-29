/** Supported UI locales. Domain content (word meanings) is not localized. */
export const LOCALES = ["vi", "en"] as const;
export type Locale = (typeof LOCALES)[number];

/** The user base is Vietnamese-speaking, so Vietnamese is the default UI. */
export const DEFAULT_LOCALE: Locale = "vi";

/** Cookie that persists the chosen locale across requests (server + client). */
export const LOCALE_COOKIE = "linguistai-locale";

export const LOCALE_LABELS: Record<Locale, string> = {
  vi: "Tiếng Việt",
  en: "English",
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}
