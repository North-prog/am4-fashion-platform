"use client";

import { useActionState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { submitContact, type FormState } from "@/server/actions";
import { Field, FormMessage, Honeypot, fieldProps } from "./form-parts";

const KINDS = ["general", "custom_order", "international", "press"] as const;

export function ContactForm({ defaultKind = "general", defaultSubject = "" }: { defaultKind?: string; defaultSubject?: string }) {
  const t = useTranslations("contact.form");
  const locale = useLocale();
  const [state, action, pending] = useActionState<FormState, FormData>(submitContact, { status: "idle" });
  const e = state.errors;
  if (state.status === "success") return <FormMessage state={state} successText={t("success")} />;
  return (
    <form action={action} noValidate className="relative grid gap-8 md:grid-cols-2">
      <input type="hidden" name="locale" value={locale} />
      <Honeypot />
      <fieldset className="md:col-span-2">
        <legend className="eyebrow mb-4">{t("kind")}</legend>
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <label key={k} className="cursor-pointer">
              <input type="radio" name="kind" value={k} defaultChecked={k === (KINDS.includes(defaultKind as never) ? defaultKind : "general")} className="peer sr-only" />
              <span className="inline-block border border-line px-4 py-2 text-sm transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline peer-focus-visible:outline-1">{t(`kinds.${k}`)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Field label={t("name")} name="name" error={e?.name}><input {...fieldProps("name", e)} className="field" autoComplete="name" required maxLength={120} /></Field>
      <Field label={t("email")} name="email" error={e?.email}><input {...fieldProps("email", e)} type="email" className="field" autoComplete="email" required maxLength={200} dir="ltr" /></Field>
      <Field label={t("phone")} name="phone" error={e?.phone}><input {...fieldProps("phone", e)} type="tel" className="field" autoComplete="tel" maxLength={40} dir="ltr" /></Field>
      <Field label={t("country")} name="country" error={e?.country}><input {...fieldProps("country", e)} className="field" autoComplete="country-name" maxLength={80} /></Field>
      <div className="md:col-span-2">
        <Field label={t("subject")} name="subject" error={e?.subject}><input {...fieldProps("subject", e)} className="field" defaultValue={defaultSubject} maxLength={160} /></Field>
      </div>
      <div className="md:col-span-2">
        <Field label={t("message")} name="message" error={e?.message}><textarea {...fieldProps("message", e)} rows={6} className="field resize-y" required maxLength={5000} /></Field>
      </div>
      <div className="md:col-span-2">
        <label className="flex items-start gap-3 text-sm text-muted">
          <input type="checkbox" name="consent" className="mt-1 h-4 w-4 accent-[var(--color-ink)]" aria-invalid={Boolean(e?.consent) || undefined} aria-describedby={e?.consent ? "consent-error" : undefined} />
          <span>{t("consent")}</span>
        </label>
        {e?.consent && <ConsentError code={e.consent} />}
      </div>
      <div className="flex flex-col gap-4 md:col-span-2">
        <FormMessage state={state} successText={t("success")} />
        <button type="submit" disabled={pending} className="btn btn-solid self-start">{pending ? t("sending") : t("submit")}</button>
      </div>
    </form>
  );
}

function ConsentError({ code }: { code: string }) {
  const t = useTranslations("errors");
  return <p id="consent-error" role="alert" className="mt-2 text-sm text-[#9b2c2c]">{t.has(code) ? t(code) : code}</p>;
}
