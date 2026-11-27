import type { SiteSettingsData } from "@/lib/types";

/**
 * Neutral fallback used only if the settings row has not been seeded yet.
 * Real business information lives in the database (site_settings) — never edit it here.
 */
export const fallbackSettings: SiteSettingsData = {
  brand: { name: { en: "AM4" }, tagline: { en: "Custom fashion and bespoke tailoring" }, monogram: "AM4" },
  designer: { name: { en: "The Designer" }, title: { en: "Founder & Creative Director" } },
  contact: {
    email: "hello@example.com",
    phone: "",
    address: { en: "" },
    hours: { en: "" },
    internationalNote: { en: "" },
  },
  social: [],
  theme: {
    colors: {
      paper: "#f6f2ec", surface: "#efe8df", ink: "#1b1916", muted: "#6f675d",
      line: "#d9d0c4", accent: "#7a5c3e", accentInk: "#f6f2ec",
    },
    fonts: { display: "cormorant", body: "manrope", persian: "vazirmatn" },
  },
  commerce: { currency: "USD", units: "metric", shipsInternationally: true },
  seo: { title: { en: "AM4"}, description: { en: "Custom fashion and bespoke tailoring" } },
};
