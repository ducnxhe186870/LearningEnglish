import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, type Locale } from "./config";
import { createTranslator, type TranslateFn } from "./translate";

/** Read the active locale from the cookie (Server Components / route handlers). */
export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  const value = store.get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

/** Server-side translator bound to the request's locale. */
export async function getServerTranslator(): Promise<{
  locale: Locale;
  t: TranslateFn;
}> {
  const locale = await getLocale();
  return { locale, t: createTranslator(locale) };
}
