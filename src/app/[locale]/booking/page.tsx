import type { Metadata } from "next";
import { pageMeta } from "@/server/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageIntro } from "@/components/ui/page-intro";
import { BookingForm } from "@/components/forms/booking-form";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "booking" });
  return pageMeta(locale, "/booking", { title: t("title"), description: t("intro") });
}

export default async function BookingPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ type?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("booking");
  const steps = t.raw("steps") as string[];
  const minDate = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
  return (
    <>
      <PageIntro eyebrow={t("types.consultation")} title={t("title")} intro={t("intro")} />
      <section className="container-x grid gap-16 pb-28 lg:grid-cols-12">
        <div className="lg:col-span-7"><BookingForm minDate={minDate} defaultType={["consultation", "measurement", "fitting"].includes(sp.type ?? "") ? sp.type : "consultation"} /></div>
        <aside className="lg:col-span-4 lg:col-start-9">
          <p className="eyebrow mb-6">{t("how")}</p>
          <ol className="space-y-6">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-5 border-b border-line pb-6">
                <span className="display text-3xl text-accent">{new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en").format(i + 1)}</span>
                <span className="pt-2">{s}</span>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-xs text-muted">{t("note")}</p>
        </aside>
      </section>
    </>
  );
}
