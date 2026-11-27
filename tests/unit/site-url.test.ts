import { afterEach, describe, expect, it, vi } from "vitest";
import { PRODUCTION_URL, pageAlternates, siteUrl } from "@/lib/site-url";

afterEach(() => vi.unstubAllEnvs());

describe("siteUrl()", () => {
  it("uses SITE_URL when set and strips a trailing slash", () => {
    vi.stubEnv("SITE_URL", "https://am4.northprog.workers.dev/");
    expect(siteUrl()).toBe("https://am4.northprog.workers.dev");
  });
  it("falls back to the am4 Worker URL in production", () => {
    vi.stubEnv("SITE_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(siteUrl()).toBe(PRODUCTION_URL);
    expect(PRODUCTION_URL).toBe("https://am4.northprog.workers.dev");
  });
  it("falls back to localhost in development", () => {
    vi.stubEnv("SITE_URL", "");
    vi.stubEnv("NODE_ENV", "development");
    expect(siteUrl()).toBe("http://localhost:3000");
  });
});

describe("pageAlternates()", () => {
  it("builds canonical and hreflang paths per page", () => {
    expect(pageAlternates("fa", "/collections")).toEqual({
      canonical: "/fa/collections",
      languages: { en: "/en/collections", fa: "/fa/collections", "x-default": "/en/collections" },
    });
  });
});
