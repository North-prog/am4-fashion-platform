import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { listMeasurementFields } from "@/server/services/studio";
import { MeasurementForm } from "@/components/account/measurement-form";
import { SectionTitle } from "@/components/account/ui";

export default async function NewMeasurementPage() {
  const t = await getTranslations("account.measurements");
  const fields = await listMeasurementFields();
  return (
    <div>
      <Link href="/account/measurements" className="link-underline mb-6 inline-block text-sm">← {t("title")}</Link>
      <SectionTitle>{t("add")}</SectionTitle>
      <p className="mb-8 max-w-2xl text-muted">{t("howTo")}</p>
      <MeasurementForm fields={fields} />
    </div>
  );
}
