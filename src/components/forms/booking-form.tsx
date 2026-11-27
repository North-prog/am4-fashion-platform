"use client";

import { useActionState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { requestBooking, type FormState } from "@/server/actions";
import { Field, FormMessage, Honeypot, fieldProps } from "./form-parts";

export function BookingForm({ minDate, defaultType = "consultation" }: { minDate: string; defaultType?: string }) {
  const t = useTranslations("booking");
  const tf = useTranslations("contact.form");
  const te = useTranslations("errors");
  const locale = useLocale();
  const [state, action, pending] = useActionState<FormState, FormData>(requestBooking, { status: "idle" });
  const e = state.errors;
  if (state.status === "success") return <FormMessage state={state} successText={t("success")} />;
  const Choice = ({ name, value, label, checked }: { name: string; value: string; label: string; checked?: boolean }) => (
    <label className="cursor-pointer">
      <input type="radio" name={name} value={value} defaultChecked={checked} className="peer sr-only" />
      <span className="inline-block border border-line px-4 py-2 text-sm transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline peer-focus-visible:outline-1">{label}</span>
    </label>
  );
  return (
    <form action={action} noValidate className="relative grid gap-8 md:grid-cols-2">
      <input type="hidden" name="locale" value={locale} />
      <Honeypot />
      <fieldset className="md:col-span-2">
        <legend className="eyebrow mb-4">{t("type")}</legend>
        <div className="flex flex-wrap gap-2">
          {(["consultation", "measurement", "fitting"] as const).map((k) => <Choice key={k} name="appointmentType" value={k} label={t(`types.${k}`)} checked={k === defaultType} />)}
        </div>
      </fieldset>
      <fieldset className="md:col-span-2">
        <legend className="eyebrow mb-4">{t("mode")}</legend>
        <div className="flex flex-wrap gap-2">
          {(["studio", "video"] as const).map((k, i) => <Choice key={k} name="mode" value={k} label={t(`modes.${k}`)} checked={i === 0} />)}
        </div>
      </fieldset>
      <Field label={t("date1")} name="date1" error={e?.date1}><input {...fieldProps("date1", e)} type="date" min={minDate} className="field" required /></Field>
      <Field label={t("date2")} name="date2" error={e?.date2}><input {...fieldProps("date2", e)} type="date" min={minDate} className="field" /></Field>
      <Field label={t("timeOfDay")} name="timeOfDay" error={e?.timeOfDay}>
        <select {...fieldProps("timeOfDay", e)} className="field" defaultValue="any">
          {(["morning", "afternoon", "evening", "any"] as const).map((k) => <option key={k} value={k}>{t(`times.${k}`)}</option>)}
        </select>
      </Field>
      <div className="hidden md:block" />
      <Field label={tf("name")} name="name" error={e?.name}><input {...fieldProps("name", e)} className="field" autoComplete="name" required maxLength={120} /></Field>
      <Field label={tf("email")} name="email" error={e?.email}><input {...fieldProps("email", e)} type="email" className="field" autoComplete="email" required dir="ltr" maxLength={200} /></Field>
      <Field label={tf("phone")} name="phone" error={e?.phone}><input {...fieldProps("phone", e)} type="tel" className="field" autoComplete="tel" dir="ltr" maxLength={40} /></Field>
      <Field label={tf("country")} name="country" error={e?.country}><input {...fieldProps("country", e)} className="field" autoComplete="country-name" maxLength={80} /></Field>
      <div className="md:col-span-2">
        <Field label={t("message")} name="message" error={e?.message}><textarea {...fieldProps("message", e)} rows={4} className="field resize-y" maxLength={3000} /></Field>
      </div>
      <div className="md:col-span-2">
        <label className="flex items-start gap-3 text-sm text-muted">
          <input type="checkbox" name="consent" className="mt-1 h-4 w-4 accent-[var(--color-ink)]" aria-invalid={Boolean(e?.consent) || undefined} />
          <span>{tf("consent")}</span>
        </label>
        {e?.consent && <p role="alert" className="mt-2 text-sm text-[#9b2c2c]">{te(e.consent)}</p>}
      </div>
      <div className="flex flex-col gap-4 md:col-span-2">
        <FormMessage state={state} successText={t("success")} />
        <button type="submit" disabled={pending} className="btn btn-solid self-start">{pending ? tf("sending") : t("submit")}</button>
      </div>
    </form>
  );
}
