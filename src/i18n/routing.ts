import { defineRouting } from "next-intl/routing";

/**
 * To add a language: add its code here, create src/i18n/messages/<code>.json,
 * and add its direction to `localeDirection`. Content fields fall back to English.
 */
export const routing = defineRouting({
  locales: ["en", "fa"],
  defaultLocale: "en",
  localePrefix: "always",
});

export type AppLocale = (typeof routing.locales)[number];

export const localeDirection: Record<AppLocale, "ltr" | "rtl"> = { en: "ltr", fa: "rtl" };
export const localeLabel: Record<AppLocale, string> = { en: "English", fa: "فارسی" };
