"use client";

import { useActionState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { toggleFavorite } from "@/server/account-actions";
import type { ActionState } from "@/server/action-utils";

export function FavoriteButton({ modelId, initial, signedIn, slug }: { modelId: string; initial: boolean; signedIn: boolean; slug: string }) {
  const t = useTranslations("account.favorites");
  const locale = useLocale();
  const [state, action, pending] = useActionState<ActionState<{ favorite: boolean }>, FormData>(toggleFavorite, { status: "idle" });
  const fav = state.status === "success" ? !!state.data?.favorite : initial;
  if (!signedIn) {
    return <Link href={{ pathname: "/login", query: { next: `/${locale}/designs/${slug}` } }} className="link-underline text-sm">♡ {t("signInToSave")}</Link>;
  }
  return (
    <form action={action}>
      <input type="hidden" name="modelId" value={modelId} />
      <button type="submit" disabled={pending} aria-pressed={fav} className="link-underline text-sm">
        <span aria-hidden className={fav ? "text-accent" : ""}>{fav ? "♥" : "♡"}</span> {fav ? t("saved") : t("save")}
      </button>
    </form>
  );
}
