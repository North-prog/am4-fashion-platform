"use client";

import { useActionState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { subscribeNewsletter, type FormState } from "@/server/actions";
import { Honeypot } from "./form-parts";

export function NewsletterForm({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const t = useTranslations("newsletter");
  const te = useTranslations("errors");
  const locale = useLocale();
  const [state, action, pending] = useActionState<FormState, FormData>(subscribeNewsletter, { status: "idle" });
  const light = tone === "light";
  if (state.status === "success") return <p role="status" className="display text-2xl">{t("success")}</p>;
  const err = state.errors?.email || state.message;
  return (
    <form action={action} className="relative w-full max-w-md" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <Honeypot />
      <label htmlFor="newsletter-email" className="sr-only">{t("email")}</label>
      <div className={`flex items-end gap-4 border-b ${light ? "border-paper/40" : "border-ink/30"}`}>
        <input id="newsletter-email" name="email" type="email" required autoComplete="email" placeholder={t("email")}
          aria-invalid={Boolean(err) || undefined} aria-describedby={err ? "newsletter-error" : undefined}
          className={`w-full bg-transparent py-3 outline-none placeholder:opacity-60 ${light ? "text-paper placeholder:text-paper" : ""}`} />
        <button type="submit" disabled={pending} className={`shrink-0 pb-3 text-xs uppercase tracking-[0.2em] rtl:tracking-normal rtl:text-sm ${pending ? "opacity-50" : ""}`}>
          {pending ? "…" : t("submit")}
        </button>
      </div>
      {err && <p id="newsletter-error" role="alert" className="mt-2 text-sm opacity-90">{te.has(err) ? te(err) : err}</p>}
    </form>
  );
}
