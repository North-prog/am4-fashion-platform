import { describe, expect, it } from "vitest";
import { themeStyle } from "@/lib/theme";
import { formatMoney, tr } from "@/lib/i18n-utils";
import { fallbackSettings } from "@/server/defaults";

describe("tr()", () => {
  it("uses the requested locale, then English", () => {
    expect(tr({ en: "Gown", fa: "لباس" }, "fa")).toBe("لباس");
    expect(tr({ en: "Gown" }, "fa")).toBe("Gown");
    expect(tr(null, "en")).toBe("");
  });
});

describe("themeStyle()", () => {
  it("maps settings to CSS variables", () => {
    const s = themeStyle(fallbackSettings.theme);
    expect(s["--color-ink"]).toBe("#1b1916");
    expect(s["--font-display"]).toContain("Cormorant");
  });
  it("refuses non-hex colours (CSS injection guard)", () => {
    const theme = { ...fallbackSettings.theme, colors: { ...fallbackSettings.theme.colors, ink: "red;}body{display:none" } };
    expect(themeStyle(theme)["--color-ink"]).toBe("#1b1916");
  });
});

describe("formatMoney()", () => {
  it("formats minor units per locale", () => {
    expect(formatMoney(190000, "USD", "en")).toBe("$1,900");
    expect(formatMoney(190000, "USD", "fa")).toMatch(/۱٬۹۰۰/);
  });
});
