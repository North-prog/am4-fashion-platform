import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/server/auth/session";
import { getMeasurementProfile } from "@/server/services/account";
import { listMeasurementFields } from "@/server/services/studio";
import { recommendSize } from "@/lib/size";
import { fromCanonical, unitLabel } from "@/lib/units";
import { formatNumber, tr } from "@/lib/i18n-utils";
import { MeasurementForm } from "@/components/account/measurement-form";
import { formatDate, Notice, Panel, SectionTitle } from "@/components/account/ui";

export default async function EditMeasurementPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const user = await requireUser();
  const t = await getTranslations("account.measurements");
  const [data, fields] = await Promise.all([getMeasurementProfile(id, user.id), listMeasurementFields()]);
  if (!data) notFound();
  const { profile, revisions } = data;
  const sizes = (["women", "men"] as const).map((chart) => ({ chart, rec: recommendSize(profile.values, chart) }));
  return (
    <div className="space-y-10">
      <div>
        <Link href="/account/measurements" className="link-underline mb-6 inline-block text-sm">← {t("title")}</Link>
        <SectionTitle>{profile.name}</SectionTitle>
        {profile.verifiedAt ? <Notice>{t("verifiedOn", { date: formatDate(profile.verifiedAt, locale) })}</Notice> : <Notice>{t("unverifiedNote")}</Notice>}
      </div>
      <MeasurementForm fields={fields} profile={profile} />
      <Panel title={t("sizeGuide")}>
        <p className="mb-4 text-sm text-muted">{t("sizeGuideNote")}</p>
        <dl className="grid gap-4 sm:grid-cols-2">
          {sizes.map(({ chart, rec }) => (
            <div key={chart} className="border border-line p-4">
              <dt className="eyebrow mb-2">{t(`chart_${chart}`)}</dt>
              <dd className="display text-3xl">{rec ? rec.size : "—"}</dd>
              {rec && <dd className="mt-1 text-xs text-muted">{rec.fit === "between" ? t("fitBetween") : t("fitExact")}</dd>}
            </div>
          ))}
        </dl>
      </Panel>
      {revisions.length > 1 && (
        <Panel title={t("history")}>
          <ul className="divide-y divide-line text-sm">
            {revisions.map((r) => (
              <li key={r.id} className="py-3">
                <p className="mb-1 text-muted">{formatDate(r.createdAt, locale, true)}</p>
                <p className="flex flex-wrap gap-x-4 gap-y-1" dir="auto">
                  {fields.filter((f) => r.values[f.key] != null).map((f) => <span key={f.key}>{tr(f.label, locale)}: <span dir="ltr">{formatNumber(fromCanonical(r.values[f.key], f.kind, profile.unitSystem), locale)} {unitLabel(f.kind, profile.unitSystem)}</span></span>)}
                </p>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
