/** Measurements are stored in centimetres / kilograms; converted only for display and input. */
export type UnitSystem = "metric" | "imperial";
export type FieldKind = "length" | "weight";

const CM_PER_IN = 2.54;
const KG_PER_LB = 0.45359237;

export function toCanonical(value: number, kind: FieldKind, system: UnitSystem) {
  if (system === "metric") return value;
  return kind === "length" ? value * CM_PER_IN : value * KG_PER_LB;
}

export function fromCanonical(value: number, kind: FieldKind, system: UnitSystem) {
  if (system === "metric") return Math.round(value * 10) / 10;
  return Math.round((kind === "length" ? value / CM_PER_IN : value / KG_PER_LB) * 10) / 10;
}

export function unitLabel(kind: FieldKind, system: UnitSystem) {
  if (kind === "weight") return system === "metric" ? "kg" : "lb";
  return system === "metric" ? "cm" : "in";
}

/** Plausible ranges in canonical units, used for server-side validation. */
export const RANGES: Record<FieldKind, [number, number]> = { length: [5, 260], weight: [20, 300] };
