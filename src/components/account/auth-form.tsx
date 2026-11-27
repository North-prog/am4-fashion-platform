"use client";

import { useActionState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { login, register } from "@/server/auth-actions";
import type { ActionState } from "@/server/action-utils";
import { Field, FormMessage, fieldProps } from "@/components/forms/form-parts";

export function AuthForm({ mode, next }: { mode: "login" | "register"; next?: string }) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [state, action, pending] = useActionState<ActionState, FormData>(mode === "login" ? login : register, { status: "idle" });
  const e = state.errors;
  return (
    <form action={action} noValidate className="flex flex-col gap-7">
      <input type="hidden" name="locale" value={locale} />
      {next && <input type="hidden" name="next" value={next} />}
      {mode === "register" && (
        <Field label={t("name")} name="name" error={e?.name}>
          <input {...fieldProps("name", e)} className="field" autoComplete="name" required maxLength={120} />
        </Field>
      )}
      <Field label={t("email")} name="email" error={e?.email}>
        <input {...fieldProps("email", e)} type="email" className="field" autoComplete="email" required maxLength={200} dir="ltr" />
      </Field>
      <Field label={t("password")} name="password" error={e?.password} hint={mode === "register" ? t("passwordHint") : undefined}>
        <input {...fieldProps("password", e)} type="password" className="field" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "register" ? 8 : 1} maxLength={200} dir="ltr" />
      </Field>
      {mode === "register" && (
        <div>
          <label className="flex items-start gap-3 text-sm text-muted">
            <input type="checkbox" name="consent" className="mt-1 h-4 w-4 accent-[var(--color-ink)]" aria-invalid={Boolean(e?.consent) || undefined} />
            <span>{t("consent")}</span>
          </label>
          {e?.consent && <ErrorText code={e.consent} />}
        </div>
      )}
      <FormMessage state={state} successText="" />
      <button type="submit" disabled={pending} className="btn btn-solid">{pending ? t("working") : mode === "login" ? t("signIn") : t("createAccount")}</button>
      <p className="text-sm text-muted">
        {mode === "login" ? t("noAccount") : t("haveAccount")}{" "}
        <Link href={{ pathname: mode === "login" ? "/register" : "/login", query: next ? { next } : {} }} className="link-underline text-ink">
          {mode === "login" ? t("createAccount") : t("signIn")}
        </Link>
      </p>
    </form>
  );
}

export function ErrorText({ code, id }: { code: string; id?: string }) {
  const t = useTranslations("errors");
  return <p id={id} role="alert" className="mt-2 text-sm text-[#9b2c2c]">{t.has(code) ? t(code) : code}</p>;
}
