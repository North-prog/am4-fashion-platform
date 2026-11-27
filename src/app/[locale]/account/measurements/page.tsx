import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/server/auth/session";
import { listMeasurementProfiles } from "@/server/services/account";
import { listMeasurementFields } from "@/server/services/studio";
import { fromCanonical, unitLabel } from "@/lib/units";
import { formatNumber, tr } from "@/lib/i18n-utils";
import { formatDate, SectionTitle } from "@/components/account/ui";
import { deleteMeasurementProfile } from "@/server/account-actions";

export default async function MeasurementsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const user = await requireUser();
  const t = await getTranslations("account.measurements");
  const [profiles, fields] = await Promise.all([listMeasurementProfiles(user.id), listMeasurementFields()]);
  return (
    <div>
      <SectionTitle action={profiles.length < 20 ? <Link href="/account/measurements/new" className="btn btn-solid min-h-10 px-5">{t("add")}</Link> : undefined}>{t("title")}</SectionTitle>
      <p className="mb-8 max-w-2xl text-muted">{t("intro")}</p>
      {profiles.length === 0 ? <p className="border border-line p-8 text-muted">{t("empty")}</p> : (
        <ul className="grid gap-4 md:grid-cols-2">
          {profiles.map((p) => (
            <li key={p.id} className="flex flex-col border border-line p-6">
              <div className="mb-4 flex items-start justify-between gap-4">
                <div><p className="display text-2xl">{p.name}</p><p className="text-sm text-muted">{t("updated", { date: formatDate(p.updatedAt, locale) })}</p></div>
                <span className={`border px-2 py-1 text-[0.65rem] uppercase tracking-[0.14em] rtl:tracking-normal ${p.verifiedAt ? "border-accent text-accent" : "border-line text-muted"}`}>{p.verifiedAt ? t("verified") : t("unverified")}</span>
              </div>
              <dl className="mb-6 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                {fields.filter((f) => p.values[f.key] != null).slice(0, 6).map((f) => (
                  <div key={f.key} className="flex justify-between gap-2"><dt className="text-muted">{tr(f.label, locale)}</dt><dd dir="ltr">{formatNumber(fromCanonical(p.values[f.key], f.kind, p.unitSystem), locale)} {unitLabel(f.kind, p.unitSystem)}</dd></div>
                ))}
              </dl>
              <div className="mt-auto flex items-center gap-6">
                <Link href={`/account/measurements/${p.id}`} className="link-underline text-sm">{t("edit")}</Link>
                <form action={deleteMeasurementProfile}><input type="hidden" name="id" value={p.id} /><button className="text-sm text-muted hover:text-[#9b2c2c]">{t("delete")}</button></form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
