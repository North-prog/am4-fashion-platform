import { getTranslations } from "next-intl/server";
import { adminPage } from "@/server/admin/guard";
import { listStatuses } from "@/server/services/orders";
import { saveOrderStatus } from "@/server/admin/config-actions";
import { tr } from "@/lib/i18n-utils";
import { ActionForm, Checkbox, Input, Select, Submit } from "@/components/forms/action-form";
import { LocalizedInput } from "@/components/admin/fields";
import { Panel } from "@/components/account/ui";

export default async function AdminWorkflow({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  await adminPage();
  const t = await getTranslations("admin.workflow");
  const statuses = await listStatuses(true);
  return (
    <div className="space-y-8">
      <h1 className="display text-4xl">{t("title")}</h1>
      <p className="max-w-3xl text-sm text-muted">{t("intro")}</p>
      <Panel title={t("stages")}>
        <ul className="divide-y divide-line">
          {statuses.map((s) => (
            <li key={s.key}><details className="py-2">
              <summary className="cursor-pointer text-sm">{tr(s.label, locale)} <span className="text-muted">· {s.key} · {t(`phases.${s.phase}`)}{s.isSystem ? ` · ${t("system")}` : ""}{!s.isActive ? ` · ${t("inactive")}` : ""}</span></summary>
              <ActionForm action={saveOrderStatus} successText={t("saved")} className="mt-3 grid gap-3">
                <input type="hidden" name="existing" value="1" /><input type="hidden" name="key" value={s.key} />
                <LocalizedInput name="label" label={t("label")} value={s.label} required />
                <div className="grid gap-3 md:grid-cols-3"><Input name="sortOrder" label={t("sort")} defaultValue={String(s.sortOrder)} dir="ltr" /></div>
                <div className="flex gap-6"><Checkbox name="notifyCustomer" label={t("notify")} defaultChecked={s.notifyCustomer} />{!s.isSystem && <Checkbox name="isActive" label={t("active")} defaultChecked={s.isActive} />}</div>
                <Submit className="btn btn-outline self-start">{t("save")}</Submit>
              </ActionForm>
            </details></li>
          ))}
        </ul>
      </Panel>
      <Panel title={t("addStage")}>
        <ActionForm action={saveOrderStatus} successText={t("saved")} reset className="grid gap-3">
          <LocalizedInput name="label" label={t("label")} required />
          <div className="grid gap-3 md:grid-cols-3">
            <Input name="key" label={t("key")} dir="ltr" hint={t("keyHint")} />
            <Select name="phase" label={t("phase")} defaultValue="production" options={(["intake", "quote", "payment", "production", "delivery"] as const).map((p) => ({ value: p, label: t(`phases.${p}`) }))} />
            <Input name="sortOrder" label={t("sort")} defaultValue="65" dir="ltr" hint={t("sortHint")} />
          </div>
          <div className="flex gap-6"><Checkbox name="notifyCustomer" label={t("notify")} defaultChecked /><Checkbox name="isActive" label={t("active")} defaultChecked /></div>
          <Submit className="btn btn-solid self-start">{t("add")}</Submit>
        </ActionForm>
      </Panel>
    </div>
  );
}
