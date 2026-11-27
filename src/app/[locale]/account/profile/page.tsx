import { getTranslations } from "next-intl/server";
import { requireUser } from "@/server/auth/session";
import { changePassword, updateProfile } from "@/server/account-actions";
import { ActionForm, Input, Select, Submit } from "@/components/forms/action-form";
import { Panel, SectionTitle } from "@/components/account/ui";

export default async function ProfilePage() {
  const user = await requireUser();
  const t = await getTranslations("account.profile");
  return (
    <div className="space-y-10">
      <SectionTitle>{t("title")}</SectionTitle>
      <Panel title={t("details")}>
        <ActionForm action={updateProfile} successText={t("saved")} className="grid gap-6 md:grid-cols-2">
          <Input name="name" label={t("name")} defaultValue={user.name} autoComplete="name" required maxLength={120} />
          <Input name="email_display" label={t("email")} defaultValue={user.email} disabled dir="ltr" hint={t("emailHint")} />
          <Input name="phone" label={t("phone")} defaultValue={user.phone ?? ""} type="tel" autoComplete="tel" maxLength={40} dir="ltr" />
          <Input name="country" label={t("country")} defaultValue={user.country ?? ""} autoComplete="country-name" maxLength={80} />
          <Select name="locale" label={t("language")} defaultValue={user.locale} options={[{ value: "en", label: "English" }, { value: "fa", label: "فارسی" }]} />
          <div className="md:col-span-2"><Submit>{t("save")}</Submit></div>
        </ActionForm>
      </Panel>
      <Panel title={t("password")}>
        <ActionForm action={changePassword} successText={t("passwordChanged")} reset className="grid gap-6 md:grid-cols-2">
          <Input name="current" type="password" label={t("currentPassword")} autoComplete="current-password" dir="ltr" required />
          <Input name="next" type="password" label={t("newPassword")} autoComplete="new-password" dir="ltr" required minLength={8} />
          <div className="md:col-span-2"><Submit>{t("changePassword")}</Submit></div>
        </ActionForm>
      </Panel>
    </div>
  );
}
