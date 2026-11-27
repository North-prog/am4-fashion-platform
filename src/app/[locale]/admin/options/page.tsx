import { getTranslations } from "next-intl/server";
import { asc } from "drizzle-orm";
import { adminPage } from "@/server/admin/guard";
import { getDb, schema } from "@/server/db";
import { getPricingConfig, listMeasurementFields, listOptionGroups, type OptionGroup } from "@/server/services/studio";
import { saveMeasurementField, saveOption, saveOptionGroup } from "@/server/admin/catalog-actions";
import { formatMoney, tr } from "@/lib/i18n-utils";
import { ActionForm, Checkbox, Input, Select, Submit } from "@/components/forms/action-form";
import { CheckboxGroup, LocalizedInput } from "@/components/admin/fields";
import { Panel } from "@/components/account/ui";

const SILHOUETTES = ["dress", "top", "outerwear", "trousers", "skirt", "suit"] as const;
const SLOTS = ["", "neckline", "collar", "sleeves", "length", "fit", "detail"] as const;

export default async function AdminOptions({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  await adminPage();
  const t = await getTranslations("admin.options");
  const tc = await getTranslations("admin.catalog");
  const db = await getDb();
  const [groups, fields, cats, pricing] = await Promise.all([
    listOptionGroups(true), listMeasurementFields(true),
    db.select({ id: schema.categories.id, name: schema.categories.name }).from(schema.categories).orderBy(asc(schema.categories.sortOrder)), getPricingConfig(),
  ]);
  const catOpts = cats.map((c) => ({ value: c.id, label: tr(c.name, locale) }));
  const groupForm = (g?: OptionGroup) => (
    <ActionForm action={saveOptionGroup} successText={t("saved")} className="grid gap-4">
      {g && <input type="hidden" name="id" value={g.id} />}
      <LocalizedInput name="name" label={t("groupName")} value={g?.name} required />
      <LocalizedInput name="help" label={t("help")} value={g?.help} />
      <div className="grid gap-4 md:grid-cols-3">
        <Input name="key" label={t("key")} defaultValue={g?.key ?? ""} dir="ltr" readOnly={!!g} />
        <Select name="previewSlot" label={t("previewSlot")} defaultValue={g?.previewSlot ?? ""} options={SLOTS.map((s) => ({ value: s, label: s ? t(`slots.${s}`) : "—" }))} />
        <Input name="sortOrder" label={t("sort")} defaultValue={String(g?.sortOrder ?? 0)} dir="ltr" />
      </div>
      <CheckboxGroup name="silhouettes" label={t("silhouettes")} options={SILHOUETTES.map((s) => ({ value: s, label: tc(`silhouettes.${s}`) }))} selected={g?.silhouettes ?? []} />
      <CheckboxGroup name="categoryIds" label={t("categories")} options={catOpts} selected={g?.categoryIds ?? []} />
      <div className="flex gap-6"><Checkbox name="isRequired" label={t("required")} defaultChecked={g?.isRequired ?? true} /><Checkbox name="isActive" label={t("active")} defaultChecked={g?.isActive ?? true} /></div>
      <Submit className="btn btn-outline self-start">{g ? t("save") : t("add")}</Submit>
    </ActionForm>
  );
  const optionForm = (g: OptionGroup, o?: OptionGroup["options"][number]) => (
    <ActionForm action={saveOption} successText={t("saved")} className="grid gap-3">
      <input type="hidden" name="groupId" value={g.id} />
      {o && <input type="hidden" name="id" value={o.id} />}
      <LocalizedInput name="name" label={t("optionName")} value={o?.name} required />
      <div className="grid gap-3 md:grid-cols-6">
        <Input name="key" label={t("key")} defaultValue={o?.key ?? ""} dir="ltr" />
        <Input name="priceDelta" label={t("priceDelta", { currency: pricing.currency })} defaultValue={o ? (o.priceDelta / 100).toFixed(2) : "0"} dir="ltr" inputMode="decimal" />
        <Input name="complexityDelta" label={t("complexity")} defaultValue={String(o?.complexityDelta ?? 0)} dir="ltr" inputMode="numeric" />
        <Input name="leadTimeDays" label={t("days")} defaultValue={String(o?.leadTimeDays ?? 0)} dir="ltr" inputMode="numeric" />
        <Input name="previewValue" label={t("previewValue")} defaultValue={o?.previewValue ?? ""} dir="ltr" />
        <Input name="sortOrder" label={t("sort")} defaultValue={String(o?.sortOrder ?? 0)} dir="ltr" />
      </div>
      <div className="flex gap-6"><Checkbox name="isDefault" label={t("default")} defaultChecked={o?.isDefault} /><Checkbox name="isActive" label={t("active")} defaultChecked={o?.isActive ?? true} /></div>
      <Submit className="btn btn-outline self-start">{o ? t("save") : t("addOption")}</Submit>
    </ActionForm>
  );
  type F = (typeof fields)[number];
  const fieldForm = (f?: F) => (
    <ActionForm action={saveMeasurementField} successText={t("saved")} className="grid gap-3">
      {f && <input type="hidden" name="id" value={f.id} />}
      <LocalizedInput name="label" label={t("fieldLabel")} value={f?.label} required />
      <LocalizedInput name="instructions" label={t("instructions")} value={f?.instructions} multiline rows={2} />
      <div className="grid gap-3 md:grid-cols-3">
        <Input name="key" label={t("key")} defaultValue={f?.key ?? ""} dir="ltr" readOnly={!!f} />
        <Select name="kind" label={t("kind")} defaultValue={f?.kind ?? "length"} options={[{ value: "length", label: t("length") }, { value: "weight", label: t("weightKind") }]} />
        <Input name="sortOrder" label={t("sort")} defaultValue={String(f?.sortOrder ?? 0)} dir="ltr" />
      </div>
      <CheckboxGroup name="categoryIds" label={t("categories")} options={catOpts} selected={f?.categoryIds ?? []} />
      <div className="flex gap-6"><Checkbox name="isRequired" label={t("required")} defaultChecked={f?.isRequired} /><Checkbox name="isActive" label={t("active")} defaultChecked={f?.isActive ?? true} /></div>
      <Submit className="btn btn-outline self-start">{f ? t("save") : t("add")}</Submit>
    </ActionForm>
  );
  return (
    <div className="space-y-8">
      <h1 className="display text-4xl">{t("title")}</h1>
      <p className="max-w-3xl text-sm text-muted">{t("intro")}</p>
      {groups.map((g) => (
        <Panel key={g.id} title={<>{tr(g.name, locale)} <span className="normal-case text-muted">· {g.key}{!g.isActive ? ` · ${t("inactive")}` : ""}</span></>}>
          <details className="mb-4"><summary className="cursor-pointer text-sm text-muted">{t("editGroup")}</summary><div className="mt-4">{groupForm(g)}</div></details>
          <ul className="divide-y divide-line border-t border-line">
            {g.options.map((o) => (
              <li key={o.id}><details className="py-2">
                <summary className="flex cursor-pointer flex-wrap justify-between gap-3 text-sm">
                  <span>{tr(o.name, locale)}{o.isDefault && <span className="ms-2 text-xs text-accent">{t("default")}</span>}{!o.isActive && <span className="ms-2 text-xs text-muted">{t("inactive")}</span>}</span>
                  <span className="text-muted">{o.priceDelta ? `+${formatMoney(o.priceDelta, pricing.currency, locale)}` : "—"}{o.complexityDelta ? ` · +${o.complexityDelta}` : ""}{o.leadTimeDays ? ` · ${t("daysShort", { days: o.leadTimeDays })}` : ""}</span>
                </summary>
                <div className="mt-3">{optionForm(g, o)}</div>
              </details></li>
            ))}
            <li><details className="py-2"><summary className="cursor-pointer text-sm text-accent">+ {t("addOption")}</summary><div className="mt-3">{optionForm(g)}</div></details></li>
          </ul>
        </Panel>
      ))}
      <Panel title={t("newGroup")}>{groupForm()}</Panel>
      <Panel title={t("measurementFields")}>
        <ul className="divide-y divide-line">
          {fields.map((f) => (
            <li key={f.id}><details className="py-2"><summary className="cursor-pointer text-sm">{tr(f.label, locale)} <span className="text-muted">· {f.key}{f.isRequired ? ` · ${t("required")}` : ""}{!f.isActive ? ` · ${t("inactive")}` : ""}</span></summary><div className="mt-3">{fieldForm(f)}</div></details></li>
          ))}
          <li><details className="py-2"><summary className="cursor-pointer text-sm text-accent">+ {t("addField")}</summary><div className="mt-3">{fieldForm()}</div></details></li>
        </ul>
      </Panel>
    </div>
  );
}
