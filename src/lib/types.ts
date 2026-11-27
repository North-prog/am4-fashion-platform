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

/* ---------- Phase 2+ ---------- */

export type PricingConfig = {
  currency: string;
  /** Added per point of complexity added by options (minor units). */
  laborPerComplexity: number;
  /** Multiplier applied to the subtotal for rush orders, e.g. 1.3 = +30%. */
  rushMultiplier: number;
  /** Lead-time factor for rush orders, e.g. 0.6. */
  rushTimeFactor: number;
  /** Extra weeks per complexity point above 3. */
  weeksPerExtraComplexity: number;
  depositPercent: number;
  /** Fabric waste allowance, e.g. 0.1 = +10% metres. */
  fabricAllowance: number;
};

export type Address = { name: string; line1: string; line2?: string; city: string; region?: string; postalCode?: string; country: string; phone?: string };

export type PriceLine = { key: string; label: Localized; amount: number; detail?: string };
export type PriceEstimate = {
  currency: string;
  lines: PriceLine[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  deposit: number;
  weeks: number;
  /** True when the model is "price on consultation": the figure is indicative only. */
  indicative: boolean;
};

export type DesignSnapshot = {
  modelId: string;
  modelName: Localized;
  silhouette: string;
  fabric?: { id: string; name: Localized; material: string; pattern: string; pricePerMeter: number };
  color?: { id: string; name: Localized; hex: string };
  selections: { groupKey: string; groupName: Localized; optionKey: string; optionName: Localized; previewSlot?: string | null; previewValue?: string | null }[];
  notes?: string;
};

export type MeasurementSnapshot = { profileId?: string; name: string; unitSystem: "metric" | "imperial"; values: Record<string, number>; labels: Record<string, Localized> };
