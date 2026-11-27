"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { saveMeasurementProfile } from "@/server/account-actions";
import { fromCanonical, unitLabel, type UnitSystem } from "@/lib/units";
import type { Localized } from "@/lib/types";
import { tr } from "@/lib/i18n-utils";
import { ActionForm, Input, Submit, TextArea } from "@/components/forms/action-form";

export type FieldDef = { key: string; label: Localized; instructions: Localized | null; kind: "length" | "weight"; isRequired: boolean };

export function MeasurementForm({ fields, profile }: {
  fields: FieldDef[];
  profile?: { id: string; name: string; unitSystem: UnitSystem; values: Record<string, number>; notes: string | null };
}) {
  const t = useTranslations("account.measurements");
  const locale = useLocale();
  const router = useRouter();
  const [unit, setUnit] = useState<UnitSystem>(profile?.unitSystem ?? "metric");
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.key, profile?.values[f.key] != null ? String(fromCanonical(profile.values[f.key], f.kind, profile.unitSystem)) : ""])));

  const switchUnit = (next: UnitSystem) => {
    if (next === unit) return;
    // Convert what the customer already typed so switching units never loses data.
    setValues((prev) => Object.fromEntries(fields.map((f) => {
      const n = Number(prev[f.key]?.replace(",", "."));
      if (!prev[f.key] || !Number.isFinite(n)) return [f.key, prev[f.key] ?? ""];
      const cm = unit === "metric" ? n : f.kind === "length" ? n * 2.54 : n * 0.45359237;
      return [f.key, String(fromCanonical(cm, f.kind, next))];
    })));
    setUnit(next);
  };

  return (
    <ActionForm action={saveMeasurementProfile} successText={t("saved")} className="flex flex-col gap-8"
      onSuccess={(d) => { const id = (d as { id?: string } | undefined)?.id; if (id && !profile) router.replace(`/account/measurements/${id}`); else router.refresh(); }}>
      {profile && <input type="hidden" name="id" value={profile.id} />}
      <input type="hidden" name="unitSystem" value={unit} />
      <div className="grid gap-6 md:grid-cols-2">
        <Input name="name" label={t("profileName")} defaultValue={profile?.name ?? ""} placeholder={t("profileNamePlaceholder")} required maxLength={80} />
        <fieldset>
          <legend className="eyebrow mb-2">{t("units")}</legend>
          <div className="flex gap-2">
            {(["metric", "imperial"] as const).map((u) => (
              <button key={u} type="button" onClick={() => switchUnit(u)} aria-pressed={unit === u}
                className={`border px-4 py-2 text-sm ${unit === u ? "border-ink bg-ink text-paper" : "border-line"}`}>{t(`unit_${u}`)}</button>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((f) => (
          <Input key={f.key} name={`m_${f.key}`} inputMode="decimal" dir="ltr" value={values[f.key] ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
            label={<>{tr(f.label, locale)} <span className="normal-case text-muted">({unitLabel(f.kind, unit)}){f.isRequired ? " *" : ""}</span></>}
            hint={tr(f.instructions, locale) || undefined} />
        ))}
      </div>
      <TextArea name="notes" label={t("notes")} defaultValue={profile?.notes ?? ""} maxLength={1000} rows={3} hint={t("notesHint")} />
      <Submit>{profile ? t("update") : t("create")}</Submit>
    </ActionForm>
  );
}
