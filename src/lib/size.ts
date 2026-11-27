/**
 * Rule-based size recommendation from body measurements (cm), using standard EU size charts.
 * This is a deterministic size guide, not AI: it helps customers compare with ready-to-wear sizes.
 * Garments are still cut to the full measurement profile.
 */
type Row = { size: string; chest: number; waist: number; hips: number };

const WOMEN: Row[] = [
  { size: "34 (XS)", chest: 80, waist: 64, hips: 88 }, { size: "36 (S)", chest: 84, waist: 68, hips: 92 },
  { size: "38 (M)", chest: 88, waist: 72, hips: 96 }, { size: "40 (M/L)", chest: 92, waist: 76, hips: 100 },
  { size: "42 (L)", chest: 96, waist: 80, hips: 104 }, { size: "44 (XL)", chest: 100, waist: 84, hips: 108 },
  { size: "46 (XXL)", chest: 106, waist: 90, hips: 114 }, { size: "48 (3XL)", chest: 112, waist: 96, hips: 120 },
];
const MEN: Row[] = [
  { size: "44 (XS)", chest: 88, waist: 76, hips: 92 }, { size: "46 (S)", chest: 92, waist: 80, hips: 96 },
  { size: "48 (M)", chest: 96, waist: 84, hips: 100 }, { size: "50 (L)", chest: 100, waist: 88, hips: 104 },
  { size: "52 (XL)", chest: 104, waist: 92, hips: 108 }, { size: "54 (XXL)", chest: 108, waist: 98, hips: 112 },
  { size: "56 (3XL)", chest: 112, waist: 104, hips: 116 },
];

export type SizeChart = "women" | "men";
export type SizeRecommendation = { size: string; fit: "exact" | "between"; basis: ("chest" | "waist" | "hips")[] };

export function recommendSize(values: Record<string, number>, chart: SizeChart): SizeRecommendation | null {
  const rows = chart === "women" ? WOMEN : MEN;
  const keys = (["chest", "waist", "hips"] as const).filter((k) => typeof values[k] === "number" && values[k] > 0);
  if (keys.length === 0) return null;
  // Pick the smallest size that fits every given measurement (garments are fitted to the largest one).
  const idx = Math.max(...keys.map((k) => {
    const i = rows.findIndex((r) => values[k] <= r[k]);
    return i === -1 ? rows.length - 1 : i;
  }));
  const row = rows[idx];
  const exact = keys.every((k) => row[k] - values[k] <= 2);
  return { size: row.size, fit: exact ? "exact" : "between", basis: [...keys] };
}
