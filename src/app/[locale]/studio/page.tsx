import type { Metadata } from "next";
import { pageMeta } from "@/server/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCurrentUser } from "@/server/auth/session";
import { studioCatalog } from "@/server/services/studio";
import { getSavedDesign, listMeasurementProfiles } from "@/server/services/account";
import { Studio, type StudioInitial } from "@/components/studio/studio";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "studio" });
  return pageMeta(locale, "/studio", { title: t("title"), description: t("intro") });
}

export default async function StudioPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ model?: string; design?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("studio");
  const [catalog, user] = await Promise.all([studioCatalog(), getCurrentUser()]);
  const profiles = user ? await listMeasurementProfiles(user.id) : [];

  let initial: StudioInitial = {};
  if (sp.design && user) {
    const d = await getSavedDesign(sp.design.slice(0, 64), user.id);
    if (d && catalog.models.some((m) => m.model.id === d.modelId)) {
      initial = { designId: d.id, name: d.name, modelId: d.modelId, fabricId: d.fabricId, colorId: d.colorId, selections: d.selections, rush: d.rush, notes: d.notes, measurementProfileId: d.measurementProfileId };
    }
  } else if (sp.model) {
    const m = catalog.models.find((x) => x.model.slug === sp.model);
    if (m) initial = { modelId: m.model.id };
  }

  return (
    <>
      <header className="container-x pt-32 pb-10 md:pt-40">
        <p className="eyebrow animate-rise mb-4">{t("eyebrow")}</p>
        <h1 className="display animate-rise text-5xl md:text-7xl">{t("title")}</h1>
        <p className="animate-rise mt-6 max-w-2xl text-lg text-muted">{t("intro")}</p>
      </header>
      {catalog.models.length === 0 ? (
        <p className="container-x pb-28 text-muted">{t("empty")}</p>
      ) : (
        <Studio catalog={catalog} initial={initial}
          user={{ signedIn: !!user, name: user?.name, country: user?.country, phone: user?.phone }}
          profiles={profiles.map((p) => ({ id: p.id, name: p.name, verified: !!p.verifiedAt }))} />
      )}
    </>
  );
}
