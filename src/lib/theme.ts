import type { FontKey, SiteSettingsData } from "./types";

export const FONT_STACKS: Record<FontKey, string> = {
  cormorant: `"Cormorant Garamond Variable", Georgia, serif`,
  bodoni: `"Bodoni Moda Variable", Didot, serif`,
  playfair: `"Playfair Display Variable", Georgia, serif`,
  manrope: `"Manrope Variable", system-ui, sans-serif`,
  inter: `"Inter Variable", system-ui, sans-serif`,
  vazirmatn: `"Vazirmatn Variable", Tahoma, sans-serif`,
};

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const safe = (value: string, fallback: string) => (HEX.test(value) ? value : fallback);

/** CSS custom properties from settings. Only hex colours and known font keys are accepted. */
export function themeStyle(theme: SiteSettingsData["theme"]): Record<string, string> {
  const c = theme.colors;
  return {
    "--color-paper": safe(c.paper, "#f6f2ec"),
    "--color-surface": safe(c.surface, "#efe8df"),
    "--color-ink": safe(c.ink, "#1b1916"),
    "--color-muted": safe(c.muted, "#6f675d"),
    "--color-line": safe(c.line, "#d9d0c4"),
    "--color-accent": safe(c.accent, "#7a5c3e"),
    "--color-accent-ink": safe(c.accentInk, "#f6f2ec"),
    "--font-display": FONT_STACKS[theme.fonts.display] ?? FONT_STACKS.cormorant,
    "--font-body": FONT_STACKS[theme.fonts.body] ?? FONT_STACKS.manrope,
    "--font-persian": FONT_STACKS[theme.fonts.persian] ?? FONT_STACKS.vazirmatn,
  };
}
