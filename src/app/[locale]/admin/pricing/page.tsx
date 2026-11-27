import { getTranslations } from "next-intl/server";
import { desc } from "drizzle-orm";
import { adminPage } from "@/server/admin/guard";
import { getDb, schema } from "@/server/db";
import { getPricingConfig, listShippingMethods } from "@/server/services/studio";
import { getManualPaymentConfig } from "@/server/providers/payments";
import { saveDiscount, savePaymentSettings, savePricing, saveShippingMethod } from "@/server/admin/config-actions";
import { formatMoney, tr } from "@/lib/i18n-utils";
import { ActionForm, Checkbox, Input, Select, Submit } from "@/components/forms/action-form";
import { LocalizedInput } from "@/components/admin/fields";
import { Notice, Panel } from "@/components/account/ui";

export default async function AdminPricing({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  await adminPage();
  const t = await getTranslations("admin.pricing");
  const db = await getDb();
  const [p, pay, shipping, codes] = await Promise.all([getPricingConfig(), getManualPaymentConfig(), listShippingMethods(true), db.select().from(schema.discountCodes).orderBy(desc(schema.discountCodes.createdAt))]);
  const m = (n: number) => (n / 100).toFixed(2);
  const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
  type S = (typeof shipping)[number];
  type D = (typeof codes)[number];
  const shipForm = (s?: S) => (
    <ActionForm action={saveShippingMethod} successText={t("saved")} className="grid gap-3">
      {s && <input type="hidden" name="id" value={s.id} />}
      <LocalizedInput name="name" label={t("shipName")} value={s?.name} required />
      <div className="grid gap-3 md:grid-cols-4">
        <Select name="kind" label={t("kind")} defaultValue={s?.kind ?? "domestic"} options={(["pickup", "domestic", "international"] as const).map((k) => ({ value: k, label: t(`kinds.${k}`) }))} />
        <Input name="price" label={t("price", { currency: p.currency })} defaultValue={s ? m(s.price) : "0"} dir="ltr" inputMode="decimal" />
        <Input name="estimatedDays" label={t("days")} defaultValue={s?.estimatedDays ?? ""} dir="ltr" />
        <Input name="sortOrder" label={t("sort")} defaultValue={String(s?.sortOrder ?? 0)} dir="ltr" />
      </div>
      <Checkbox name="isActive" label={t("active")} defaultChecked={s?.isActive ?? true} />
      <Submit className="btn btn-outline self-start">{s ? t("save") : t("add")}</Submit>
    </ActionForm>
  );
  const codeForm = (d?: D) => (
    <ActionForm action={saveDiscount} successText={t("saved")} className="grid gap-3">
      <div className="grid gap-3 md:grid-cols-4">
        <Input name="code" label={t("code")} defaultValue={d?.code ?? ""} dir="ltr" readOnly={!!d} className="field uppercase" />
        <Select name="type" label={t("type")} defaultValue={d?.type ?? "percent"} options={[{ value: "percent", label: t("percent") }, { value: "fixed", label: t("fixed", { currency: p.currency }) }]} />
        <Input name="value" label={t("value")} defaultValue={d ? (d.type === "percent" ? String(d.value) : m(d.value)) : ""} dir="ltr" inputMode="decimal" />
        <Input name="minSubtotal" label={t("minSubtotal")} defaultValue={d ? m(d.minSubtotal) : "0"} dir="ltr" inputMode="decimal" />
        <Input name="maxUses" label={t("maxUses")} defaultValue={d?.maxUses ? String(d.maxUses) : ""} dir="ltr" inputMode="numeric" />
        <Input name="startsAt" type="date" label={t("starts")} defaultValue={day(d?.startsAt ?? null)} />
        <Input name="endsAt" type="date" label={t("ends")} defaultValue={day(d?.endsAt ?? null)} />
        <Input name="description" label={t("note")} defaultValue={d?.description ?? ""} />
      </div>
      <Checkbox name="isActive" label={t("active")} defaultChecked={d?.isActive ?? true} />
      <Submit className="btn btn-outline self-start">{d ? t("save") : t("add")}</Submit>
    </ActionForm>
  );
  return (
    <div className="space-y-8">
      <h1 className="display text-4xl">{t("title")}</h1>
      <Panel title={t("engine")}>
        <p className="mb-4 max-w-3xl text-sm text-muted">{t("engineIntro")}</p>
        <ActionForm action={savePricing} successText={t("saved")} className="grid gap-4 md:grid-cols-4">
          <Input name="currency" label={t("currency")} defaultValue={p.currency} maxLength={3} dir="ltr" />
          <Input name="laborPerComplexity" label={t("labor", { currency: p.currency })} defaultValue={m(p.laborPerComplexity)} dir="ltr" inputMode="decimal" hint={t("laborHint")} />
          <Input name="fabricAllowance" label={t("allowance")} defaultValue={String(p.fabricAllowance)} dir="ltr" inputMode="decimal" hint={t("allowanceHint")} />
          <Input name="depositPercent" label={t("deposit")} defaultValue={String(p.depositPercent)} dir="ltr" inputMode="numeric" />
          <Input name="rushMultiplier" label={t("rushMultiplier")} defaultValue={String(p.rushMultiplier)} dir="ltr" inputMode="decimal" hint={t("rushMultiplierHint")} />
          <Input name="rushTimeFactor" label={t("rushTime")} defaultValue={String(p.rushTimeFactor)} dir="ltr" inputMode="decimal" hint={t("rushTimeHint")} />
          <Input name="weeksPerExtraComplexity" label={t("weeksPerComplexity")} defaultValue={String(p.weeksPerExtraComplexity)} dir="ltr" inputMode="decimal" />
          <div className="md:col-span-4"><Submit>{t("save")}</Submit></div>
        </ActionForm>
      </Panel>
      <Panel title={t("payments")}>
        <Notice>{t("paymentsNote")}</Notice>
        <ActionForm action={savePaymentSettings} successText={t("saved")} className="mt-4 grid gap-4">
          <Checkbox name="enabled" label={t("manualEnabled")} defaultChecked={pay.enabled} />
          <LocalizedInput name="instructions" label={t("instructions")} value={pay.instructions} multiline rows={5} />
          <p className="text-xs text-muted">{t("instructionsHint")}</p>
          <Submit className="btn btn-solid self-start">{t("save")}</Submit>
        </ActionForm>
      </Panel>
      <Panel title={t("shipping")}>
        <ul className="divide-y divide-line">
          {shipping.map((s) => <li key={s.id}><details className="py-2"><summary className="cursor-pointer text-sm">{tr(s.name, locale)} <span className="text-muted">· {formatMoney(s.price, p.currency, locale)}{!s.isActive ? ` · ${t("inactive")}` : ""}</span></summary><div className="mt-3">{shipForm(s)}</div></details></li>)}
          <li><details className="py-2"><summary className="cursor-pointer text-sm text-accent">+ {t("addShipping")}</summary><div className="mt-3">{shipForm()}</div></details></li>
        </ul>
      </Panel>
      <Panel title={t("discounts")}>
        <ul className="divide-y divide-line">
          {codes.map((d) => <li key={d.code}><details className="py-2"><summary className="cursor-pointer text-sm"><span dir="ltr" className="font-medium">{d.code}</span> <span className="text-muted">· {d.type === "percent" ? `${d.value}%` : formatMoney(d.value, p.currency, locale)} · {t("used", { count: d.usedCount })}{!d.isActive ? ` · ${t("inactive")}` : ""}</span></summary><div className="mt-3">{codeForm(d)}</div></details></li>)}
          <li><details className="py-2"><summary className="cursor-pointer text-sm text-accent">+ {t("addCode")}</summary><div className="mt-3">{codeForm()}</div></details></li>
        </ul>
      </Panel>
    </div>
  );
}
