import type { PriceEstimate, PriceLine, PricingConfig } from "./types";

/**
 * Pricing engine (pure, shared by the studio preview and the server).
 * The server always recomputes the estimate from database values; client figures are display only.
 * Staff confirm every order with a quotation before anything is payable.
 */
export type PricingModel = { basePrice: number | null; priceType: "fixed" | "from" | "quote"; complexity: number; fabricMeters: number; leadTimeWeeks: number | null };
export type PricingFabric = { pricePerMeter: number } | null;
export type PricingOption = { priceDelta: number; complexityDelta: number; leadTimeDays: number; name: PriceLine["label"] };
export type PricingDiscount = { type: "percent" | "fixed"; value: number } | null;

export const DEFAULT_PRICING: PricingConfig = {
  currency: "USD", laborPerComplexity: 8000, rushMultiplier: 1.3, rushTimeFactor: 0.6,
  weeksPerExtraComplexity: 1, depositPercent: 50, fabricAllowance: 0.1,
};

const round = (n: number) => Math.round(n / 100) * 100; // whole currency units

export function estimatePrice(input: {
  model: PricingModel;
  fabric: PricingFabric;
  options: PricingOption[];
  config: PricingConfig;
  rush?: boolean;
  discount?: PricingDiscount;
  shipping?: number;
}): PriceEstimate {
  const { model, fabric, options, config } = input;
  const lines: PriceLine[] = [];
  const base = model.basePrice ?? 0;
  lines.push({ key: "base", label: { en: "Design and making", fa: "طراحی و دوخت" }, amount: base });

  if (fabric) {
    const meters = Math.round(model.fabricMeters * (1 + config.fabricAllowance) * 10) / 10;
    lines.push({ key: "fabric", label: { en: "Fabric", fa: "پارچه" }, amount: round(meters * fabric.pricePerMeter), detail: `${meters} m` });
  }
  for (const o of options) {
    if (o.priceDelta) lines.push({ key: "option", label: o.name, amount: o.priceDelta });
  }
  const extraComplexity = options.reduce((s, o) => s + o.complexityDelta, 0);
  if (extraComplexity > 0) {
    lines.push({ key: "labor", label: { en: "Additional handwork", fa: "کار دستی اضافه" }, amount: extraComplexity * config.laborPerComplexity });
  }
  let subtotal = lines.reduce((s, l) => s + l.amount, 0);
  if (input.rush) {
    const surcharge = round(subtotal * (config.rushMultiplier - 1));
    lines.push({ key: "rush", label: { en: "Rush production", fa: "دوخت فوری" }, amount: surcharge });
    subtotal += surcharge;
  }

  let discount = 0;
  if (input.discount) {
    discount = input.discount.type === "percent" ? round((subtotal * Math.min(100, input.discount.value)) / 100) : Math.min(subtotal, input.discount.value);
  }
  const shipping = input.shipping ?? 0;
  const total = Math.max(0, subtotal - discount + shipping);

  const complexity = model.complexity + extraComplexity;
  const optionDays = options.reduce((s, o) => s + o.leadTimeDays, 0);
  let weeks = (model.leadTimeWeeks ?? 4) + Math.ceil(optionDays / 7) + Math.max(0, complexity - 3) * config.weeksPerExtraComplexity;
  if (input.rush) weeks = Math.max(1, Math.ceil(weeks * config.rushTimeFactor));

  return {
    currency: config.currency, lines, subtotal, discount, shipping, total,
    deposit: round((total * config.depositPercent) / 100), weeks,
    indicative: model.priceType === "quote" || model.basePrice == null,
  };
}
