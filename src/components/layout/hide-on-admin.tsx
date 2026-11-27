"use client";

import type { ReactNode } from "react";
import { usePathname } from "@/i18n/navigation";

/** The public header and footer are not shown inside the admin area, which has its own chrome. */
export function HideOnAdmin({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  return <>{children}</>;
}
