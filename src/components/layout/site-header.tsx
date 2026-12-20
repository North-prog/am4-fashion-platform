"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { Logo } from "@/components/brand/logo";
import { LanguageSwitcher } from "./language-switcher";

export const NAV_ITEMS = [
  { href: "/collections", key: "collections" },
  { href: "/studio", key: "studio" },
  { href: "/portfolio", key: "portfolio" },
  { href: "/about", key: "about" },
  { href: "/contact", key: "contact" },
] as const;

export function SiteHeader({ brandName, monogram, logoUrl, account }: { brandName: string; monogram: string; logoUrl?: string; account: "guest" | "customer" | "staff" }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        {t("skip")}
      </a>
      <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${scrolled || open ? "bg-paper/92 backdrop-blur-lg border-b border-line shadow-sm" : "bg-transparent/80 backdrop-blur-sm border-b border-transparent"}`}>
        <div className="container-x flex h-18 items-center justify-between gap-6 py-4">
          <Logo name={brandName} monogram={monogram} logoUrl={logoUrl} />
          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex items-center gap-5 xl:gap-8">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} aria-current={isActive(item.href) ? "page" : undefined}
                    className={`link-underline whitespace-nowrap text-[0.72rem] uppercase tracking-[0.2em] rtl:tracking-normal rtl:text-sm pb-1 ${isActive(item.href) ? "bg-[length:100%_1px]" : ""}`}>
                    {t(item.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-4">
            <LanguageSwitcher className="hidden sm:flex" />
            <Link href={account === "guest" ? "/login" : account === "staff" ? "/admin" : "/account"} className="link-underline hidden whitespace-nowrap text-[0.72rem] uppercase tracking-[0.2em] rtl:tracking-normal rtl:text-sm sm:inline">
              {account === "guest" ? t("signIn") : account === "staff" ? t("admin") : t("account")}
            </Link>
            <Link href="/booking" className="btn btn-outline hidden min-h-10 whitespace-nowrap px-5 md:inline-flex">{t("booking")}</Link>
            <button type="button" className="relative grid h-10 w-10 place-items-center lg:hidden" aria-expanded={open} aria-controls="mobile-menu"
              aria-label={open ? t("close") : t("menu")} onClick={() => setOpen((v) => !v)}>
              <span className={`absolute h-px w-6 bg-ink transition-transform duration-500 ${open ? "rotate-45" : "-translate-y-1"}`} />
              <span className={`absolute h-px w-6 bg-ink transition-transform duration-500 ${open ? "-rotate-45" : "translate-y-1"}`} />
            </button>
          </div>
        </div>
      </header>
      <div id="mobile-menu" hidden={!open} className="fixed inset-0 z-40 bg-paper pt-24 lg:hidden">
        <nav aria-label="Mobile" className="container-x flex h-full flex-col justify-between pb-10">
          <ul className="flex flex-col gap-2">
            {[{ href: "/", key: "home" } as const, ...NAV_ITEMS, { href: "/booking", key: "booking" } as const,
              account === "guest" ? { href: "/login", key: "signIn" } as const : { href: "/account", key: "account" } as const].map((item, i) => (
              <li key={item.href} className="animate-rise border-b border-line" style={{ animationDelay: `${i * 60}ms` }}>
                <Link href={item.href} className="display block py-4 text-4xl" aria-current={item.href !== "/" && isActive(item.href) ? "page" : undefined}>
                  {t(item.key)}
                </Link>
              </li>
            ))}
          </ul>
          <LanguageSwitcher />
        </nav>
      </div>
    </>
  );
}
