import { getTranslations } from "next-intl/server";
import { adminPage } from "@/server/admin/guard";
import { getSettings } from "@/server/services/content";
import { saveSiteSettings } from "@/server/admin/config-actions";
import { ActionForm, Checkbox, Input, Select, Submit } from "@/components/forms/action-form";
import { LocalizedInput } from "@/components/admin/fields";
import { Notice, Panel } from "@/components/account/ui";

export default async function AdminSettings() {
  await adminPage();
  const t = await getTranslations("admin.settings");
  const s = await getSettings();
  return (
    <div className="space-y-8">
      <h1 className="display text-4xl">{t("title")}</h1>
      <Panel>
        <ActionForm action={saveSiteSettings} successText={t("saved")} className="grid gap-6">
          <LocalizedInput name="brandName" label={t("brandName")} value={s.brand.name} required />
          <LocalizedInput name="tagline" label={t("tagline")} value={s.brand.tagline} />
          <div className="grid gap-4 md:grid-cols-3">
            <Input name="email" label={t("email")} defaultValue={s.contact.email} dir="ltr" type="email" />
            <Input name="phone" label={t("phone")} defaultValue={s.contact.phone} dir="ltr" />
            <Input name="whatsapp" label={t("whatsapp")} defaultValue={s.contact.whatsapp ?? ""} dir="ltr" />
          </div>
          <LocalizedInput name="address" label={t("address")} value={s.contact.address} multiline rows={2} />
          <LocalizedInput name="hours" label={t("hours")} value={s.contact.hours} multiline rows={2} />
          <div className="grid gap-4 md:grid-cols-3">
            <Input name="currency" label={t("currency")} defaultValue={s.commerce.currency} maxLength={3} dir="ltr" hint={t("currencyHint")} />
            <Select name="units" label={t("units")} defaultValue={s.commerce.units} options={[{ value: "metric", label: t("metric") }, { value: "imperial", label: t("imperial") }]} />
            <div className="pt-6"><Checkbox name="shipsInternationally" label={t("international")} defaultChecked={s.commerce.shipsInternationally} /></div>
          </div>
          <Submit>{t("save")}</Submit>
        </ActionForm>
      </Panel>
      <Notice>{t("moreNote")}</Notice>
    </div>
  );
}
