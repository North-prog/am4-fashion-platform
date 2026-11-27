"use client";

import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, localeLabel, type AppLocale } from "@/i18n/routing";
import { useTransition } from "react";

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const locale = useLocale();
  const t = useTranslations("nav");
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const [pending, start] = useTransition();
  return (
    <div className={`flex items-center gap-1 ${className}`} role="group" aria-label={t("language")}>
      {routing.locales.map((l, i) => (
        <span key={l} className="flex items-center gap-1">
          {i > 0 && <span aria-hidden className="text-muted">/</span>}
          <button
            type="button"
            lang={l}
            disabled={pending}
            aria-current={l === locale ? "true" : undefined}
            onClick={() => start(() => {
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              router.replace({ pathname, params } as any, { locale: l as AppLocale });
            })}
            className={`px-1 py-1 text-xs uppercase tracking-[0.18em] rtl:tracking-normal transition-colors ${l === locale ? "text-ink" : "text-muted hover:text-ink"}`}
          >
            {l === "fa" ? localeLabel.fa : l.toUpperCase()}
          </button>
        </span>
      ))}
    </div>
  );
}
