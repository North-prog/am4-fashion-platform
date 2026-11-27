import { getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getCurrentUser, isStaff } from "@/server/auth/session";
import { AuthForm } from "@/components/account/auth-form";

/** Shared layout for the sign-in and registration pages. */
export async function AuthPage({ mode, locale, next }: { mode: "login" | "register"; locale: string; next?: string }) {
  const user = await getCurrentUser();
  if (user) redirect({ href: isStaff(user) ? "/admin" : "/account", locale });
  const t = await getTranslations("auth");
  const safeNext = next && /^\/(en|fa)(\/[\w\-/?=&%.]*)?$/.test(next) ? next : undefined;
  return (
    <section className="container-x grid gap-16 pt-36 pb-28 md:grid-cols-12 md:pt-44">
      <div className="md:col-span-5">
        <p className="eyebrow animate-rise mb-6">{t("eyebrow")}</p>
        <h1 className="display animate-rise text-5xl md:text-7xl">{mode === "login" ? t("loginTitle") : t("registerTitle")}</h1>
        <p className="mt-8 max-w-md text-lg text-muted">{mode === "login" ? t("loginIntro") : t("registerIntro")}</p>
        <ul className="mt-10 space-y-3 text-sm">
          {(["benefit1", "benefit2", "benefit3"] as const).map((k) => <li key={k} className="flex gap-3"><span aria-hidden className="text-accent">—</span>{t(k)}</li>)}
        </ul>
      </div>
      <div className="md:col-span-6 md:col-start-7">
        <div className="border border-line bg-surface p-8 md:p-12"><AuthForm mode={mode} next={safeNext} /></div>
      </div>
    </section>
  );
}
