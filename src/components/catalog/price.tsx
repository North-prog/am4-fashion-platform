import { getTranslations } from "next-intl/server";
import { formatMoney } from "@/lib/i18n-utils";

export async function Price({ priceType, basePrice, currency, locale, className = "" }: {
  priceType: "fixed" | "from" | "quote"; basePrice: number | null; currency: string; locale: string; className?: string;
}) {
  const t = await getTranslations({ locale, namespace: "common" });
  if (priceType === "quote" || basePrice == null) return <span className={className}>{t("onQuote")}</span>;
  const price = formatMoney(basePrice, currency, locale);
  return <span className={className}>{priceType === "fixed" ? t("fixed", { price }) : t("from", { price })}</span>;
}
