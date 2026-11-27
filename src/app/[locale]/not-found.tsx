import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { GarmentArt } from "@/components/brand/garment-art";

export default async function NotFound() {
  const t = await getTranslations("errors");
  return (
    <section className="container-x grid min-h-[80vh] items-center gap-12 pt-32 pb-20 md:grid-cols-2">
      <div>
        <p className="eyebrow mb-6">404</p>
        <h1 className="display mb-6 text-5xl md:text-7xl">{t("notFoundTitle")}</h1>
        <p className="mb-10 max-w-md text-muted">{t("notFoundText")}</p>
        <Link href="/" className="btn btn-solid">{t("notFoundCta")}</Link>
      </div>
      <GarmentArt art="sketch" className="mx-auto aspect-[3/4] w-full max-w-sm" />
    </section>
  );
}
