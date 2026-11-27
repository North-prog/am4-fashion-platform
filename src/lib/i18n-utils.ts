import type { Localized } from "./types";

/** Picks the value for `locale`, falling back to English, then to the first non-empty value. */
export function tr(value: Localized | null | undefined, locale: string): string {
  if (!value) return "";
  return value[locale] || value.en || Object.values(value).find(Boolean) || "";
}

export function formatMoney(minor: number, currency: string, locale: string) {
  const lang = locale === "fa" ? "fa-IR" : "en-US";
  const digits = currency === "IRR" || currency === "IRT" ? 0 : 0;
  return new Intl.NumberFormat(lang, { style: "currency", currency, maximumFractionDigits: digits }).format(minor / 100);
}

export function formatNumber(n: number, locale: string) {
  return new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US").format(n);
}
