"use client";

import { useTranslations } from "next-intl";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("errors");
  return (
    <section className="container-x flex min-h-[70vh] flex-col items-start justify-center gap-6 pt-32 pb-20">
      <h1 className="display text-5xl">{t("genericTitle")}</h1>
      <p className="max-w-md text-muted">{t("server_error")}</p>
      <button type="button" onClick={reset} className="btn btn-solid">{t("retry")}</button>
    </section>
  );
}
