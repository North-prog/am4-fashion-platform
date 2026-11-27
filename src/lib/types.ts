export type Localized = { en: string } & Partial<Record<string, string>>;

export type ArtKey =
  | "gown" | "dress" | "suit" | "coat" | "shirt" | "skirt" | "trousers"
  | "jacket" | "kaftan" | "bridal" | "sketch" | "atelier" | "fabric" | "portrait";

export type MediaRole = "cover" | "sketch" | "before" | "after" | "process" | "finished" | "video" | "detail";

/**
 * An image slot. When `src` is set (an uploaded photo URL) it is shown; otherwise an
 * illustrated placeholder (`art` on a `tone` background) is drawn until photography is added.
 */
export type MediaItem = {
  src?: string;
  art?: ArtKey;
  tone?: string;
  alt: Localized;
  caption?: Localized;
  role?: MediaRole;
};

export type FontKey =
  | "cormorant" | "bodoni" | "playfair"   // display
  | "manrope" | "inter"                    // body
  | "vazirmatn";                           // Persian

export type ThemeColors = {
  paper: string;   // page background
  surface: string; // raised panels
  ink: string;     // primary text
  muted: string;   // secondary text
  line: string;    // hairlines
  accent: string;  // brand accent
  accentInk: string; // text on accent
};

export type SocialLink = { platform: "instagram" | "pinterest" | "tiktok" | "youtube" | "facebook" | "x" | "linkedin" | "telegram" | "whatsapp"; url: string };

export type SiteSettingsData = {
  brand: { name: Localized; tagline: Localized; monogram: string; logoUrl?: string };
  designer: { name: Localized; title: Localized; portrait?: MediaItem };
  contact: {
    email: string;
    phone: string;
    whatsapp?: string;
    address: Localized;
    hours: Localized;
    map?: { lat: number; lng: number; zoom?: number };
    internationalNote: Localized;
  };
  social: SocialLink[];
  theme: { colors: ThemeColors; fonts: { display: FontKey; body: FontKey; persian: FontKey } };
  commerce: { currency: string; units: "metric" | "imperial"; shipsInternationally: boolean };
  seo: { title: Localized; description: Localized };
};
