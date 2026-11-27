/**
 * Parametric technical-flat preview of a garment, drawn as SVG from the studio choices.
 * It is an illustration of the selected options (silhouette, neckline, collar, sleeves, length,
 * fit, embellishment, colour and fabric pattern), not a photographic render.
 * Pure component: safe to render on the server (order pages) and the client (studio).
 */
export type PreviewSlots = Partial<Record<"neckline" | "collar" | "sleeves" | "length" | "fit" | "detail", string | null | undefined>>;

type Props = {
  silhouette: string;
  slots: PreviewSlots;
  color?: string;
  pattern?: string;
  title?: string;
  className?: string;
};

type Pt = [number, number];
const C = 100;
const path = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
const mirror = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [2 * C - x, y]);

function shade(hex: string, amt: number) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) + amt * 255)));
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, "0")).join("")}`;
}
const isDark = (hex: string) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return false;
  const n = parseInt(m[1], 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 110;
};

const HEM: Record<string, number> = { mini: 218, knee: 262, midi: 300, maxi: 345, floor: 378 };
const COAT_HEM: Record<string, number> = { mini: 205, knee: 262, midi: 300, maxi: 340, floor: 360 };

/** Left half of a skirt from the waist (y=150) to the hem; mirrored for the right side. */
function skirtLeft(fit: string, hemY: number): Pt[] {
  const span = hemY - 150;
  switch (fit) {
    case "sheath": return [[80, 150], [74, 190], [76, 150 + span * 0.75], [77, hemY]];
    case "mermaid": {
      const knee = Math.min(hemY - 20, 255);
      return [[80, 150], [74, 190], [79, knee], [62, hemY - 8], [52, hemY]];
    }
    case "ball": return [[80, 150], [66, 175], [44, 150 + span * 0.55], [32, hemY - 6], [30, hemY]];
    default: return [[80, 150], [72, 190], [100 - (28 + span * 0.3), hemY]];
  }
}

function sleevesLeft(kind: string | null | undefined, armpitY = 112): Pt[] | null {
  switch (kind) {
    case "short": return [[68, 82], [52, 112], [63, 119], [72, armpitY]];
    case "three-quarter": return [[68, 82], [50, 172], [61, 176], [73, armpitY]];
    case "bishop": return [[68, 82], [42, 190], [40, 210], [47, 222], [60, 221], [60, 214], [73, armpitY]];
    case "long": return [[68, 82], [47, 216], [58, 219], [73, armpitY]];
    default: return null;
  }
}

function necklinePath(kind: string | null | undefined) {
  switch (kind) {
    case "v": return "M88 72 L100 104 L112 72";
    case "square": return "M88 72 L88 90 L112 90 L112 72";
    case "boat": return "M84 74 Q100 80 116 74";
    case "sweetheart": return "M88 72 L88 94 Q94 86 100 96 Q106 86 112 94 L112 72";
    case "none": return "";
    default: return "M88 72 Q100 92 112 72";
  }
}

function Collar({ kind, stroke, fill }: { kind?: string | null; stroke: string; fill: string }) {
  const s = { stroke, strokeWidth: 1, fill, strokeLinejoin: "round" as const };
  switch (kind) {
    case "mandarin": return <path d="M88 66 L88 74 Q100 80 112 74 L112 66 Q100 71 88 66Z" {...s} />;
    case "camp": return <g><path d={path([[88, 70], [76, 86], [96, 100], [100, 90]])} {...s} /><path d={path(mirror([[88, 70], [76, 86], [96, 100], [100, 90]]))} {...s} /></g>;
    case "notch": case "peak": case "shawl": {
      const left: Pt[] = kind === "shawl" ? [[88, 70], [80, 96], [92, 140], [100, 146]]
        : kind === "peak" ? [[88, 70], [84, 84], [72, 80], [80, 100], [92, 140], [100, 146]]
          : [[88, 70], [84, 86], [76, 88], [82, 102], [92, 140], [100, 146]];
      return <g><path d={path(left)} {...s} /><path d={path(mirror(left))} {...s} /><circle cx={100} cy={160} r={1.8} fill={stroke} /><circle cx={100} cy={176} r={1.8} fill={stroke} /></g>;
    }
    case "point": return <g><path d={path([[88, 70], [86, 88], [98, 84]])} {...s} /><path d={path(mirror([[88, 70], [86, 88], [98, 84]]))} {...s} /></g>;
    default: return null;
  }
}

function Pattern({ id, kind, base }: { id: string; kind?: string; base: string }) {
  const line = isDark(base) ? shade(base, 0.16) : shade(base, -0.14);
  const soft = isDark(base) ? shade(base, 0.08) : shade(base, -0.07);
  switch (kind) {
    case "stripe": return <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill={base} /><rect width="2" height="8" fill={line} /></pattern>;
    case "check": return <pattern id={id} width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill={base} /><rect width="14" height="3" fill={soft} /><rect width="3" height="14" fill={soft} /><rect y="7" width="14" height="1" fill={line} /><rect x="7" width="1" height="14" fill={line} /></pattern>;
    case "herringbone": return <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill={base} /><path d="M0 8 L4 0 M4 0 L8 8" stroke={line} strokeWidth="0.8" fill="none" /></pattern>;
    case "dots": return <pattern id={id} width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill={base} /><circle cx="4.5" cy="4.5" r="1.3" fill={line} /></pattern>;
    case "floral": return <pattern id={id} width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill={base} />{[[6, 6], [17, 16]].map(([x, y], i) => <g key={i} fill={line}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={x + 2.4 * Math.cos((a * Math.PI) / 180)} cy={y + 2.4 * Math.sin((a * Math.PI) / 180)} r="1.5" />)}<circle cx={x} cy={y} r="1" fill={base} /></g>)}</pattern>;
    case "jacquard": return <pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill={base} /><path d="M8 1 L15 8 L8 15 L1 8Z" fill="none" stroke={line} strokeWidth="0.8" /><circle cx="8" cy="8" r="1.4" fill={soft} /></pattern>;
    default: return <pattern id={id} width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill={base} /></pattern>;
  }
}

export function GarmentPreview({ silhouette, slots, color = "#d8cdbd", pattern = "solid", title, className = "" }: Props) {
  const uid = `p${(silhouette + (slots.neckline ?? "") + (slots.fit ?? "") + color + pattern).replace(/[^a-z0-9]/gi, "").slice(0, 24)}`;
  const fill = `url(#${uid})`;
  const stroke = isDark(color) ? shade(color, 0.35) : shade(color, -0.45);
  const g = { fill, stroke, strokeWidth: 1.1, strokeLinejoin: "round" as const };
  const parts: React.ReactNode[] = [];
  const sleeve = sleevesLeft(silhouette === "trousers" || silhouette === "skirt" ? null : slots.sleeves ?? (["outerwear", "suit"].includes(silhouette) ? "long" : null));
  const sleeves = sleeve && <g key="sleeves"><path d={`${path(sleeve)}Z`} {...g} /><path d={`${path(mirror(sleeve))}Z`} {...g} /></g>;
  const hemY = HEM[slots.length ?? "midi"] ?? 300;

  const legs = (fit: string, top = 150) => {
    const hw = fit === "wide" ? 40 : fit === "slim" ? 15 : 22;
    const left: Pt[] = [[76, top], [72, 200], [C - 2 - hw * 1.6, 380], [C - 6 - (fit === "wide" ? 2 : 0), 380], [C - 1, 205]];
    return <g key="legs"><path d={`${path([...left, ...mirror(left).reverse()])}Z`} {...g} /><path d={`M76 ${top} L124 ${top} L124 ${top + 8} L76 ${top + 8}Z`} {...g} /><path d={`M100 ${top + 8} L100 200`} stroke={stroke} strokeWidth={0.8} /></g>;
  };

  if (silhouette === "trousers") {
    parts.push(legs(slots.fit ?? "straight"));
  } else if (silhouette === "skirt") {
    const left = skirtLeft(slots.fit ?? "a-line", hemY);
    parts.push(<g key="skirt"><path d={`${path([...left, ...mirror(left).reverse()])}Z`} {...g} /><path d="M80 150 L120 150 L120 158 L80 158Z" {...g} /></g>);
  } else if (silhouette === "outerwear" || silhouette === "suit") {
    if (silhouette === "suit") parts.push(legs(slots.fit ?? "straight", 186));
    const coatHem = silhouette === "suit" ? 210 : COAT_HEM[slots.length ?? "knee"] ?? 262;
    const left: Pt[] = [[88, 70], [66, 82], [70, 140], [silhouette === "suit" ? 72 : 66, coatHem]];
    parts.push(sleeves);
    parts.push(<path key="body" d={`${path([...left, [100, coatHem + 4], ...mirror(left).reverse()])} Q100 78 88 70Z`} {...g} />);
    parts.push(<path key="front" d={`M100 146 L100 ${coatHem + 4}`} stroke={stroke} strokeWidth={0.8} />);
    parts.push(<g key="pockets" stroke={stroke} strokeWidth={0.9}><path d={`M74 ${Math.min(coatHem - 26, 188)} L90 ${Math.min(coatHem - 26, 188)}`} /><path d={`M110 ${Math.min(coatHem - 26, 188)} L126 ${Math.min(coatHem - 26, 188)}`} /></g>);
    parts.push(<Collar key="collar" kind={slots.collar ?? "notch"} stroke={stroke} fill={fill} />);
  } else {
    // dress or top: bodice + optional skirt
    const bodiceLeft: Pt[] = [[88, 72], [68, 82], [72, 112], [80, 150]];
    let body: Pt[];
    if (silhouette === "top") body = [...bodiceLeft, [74, 200], [100, 202]];
    else body = [...bodiceLeft, ...skirtLeft(slots.fit ?? "a-line", hemY).slice(1), [100, hemY + (slots.fit === "ball" ? 6 : 3)]];
    const right = mirror(body.slice(0, -1)).reverse();
    parts.push(sleeves);
    parts.push(<path key="body" d={`${path([...body, ...right])} L112 72 Q100 76 88 72Z`} {...g} />);
    const neck = slots.collar && silhouette === "top" && !slots.neckline ? "" : necklinePath(slots.neckline);
    if (neck) parts.push(<path key="neck" d={neck} fill="var(--color-paper, #f6f2ec)" stroke={stroke} strokeWidth={1} />);
    if (silhouette === "dress") parts.push(<path key="waist" d="M80 150 Q100 154 120 150" fill="none" stroke={stroke} strokeWidth={0.7} />);
    if (silhouette === "top") {
      parts.push(<Collar key="collar" kind={slots.collar} stroke={stroke} fill={fill} />);
      parts.push(<g key="buttons" fill={stroke}>{[104, 124, 144, 164, 184].map((y) => <circle key={y} cx={100} cy={y} r={1.4} />)}</g>);
    }
  }

  // Embellishment overlays
  const accent = "#c9a45c";
  if (slots.detail === "embroidery") {
    parts.push(<g key="emb" fill="none" stroke={accent} strokeWidth={0.9}>{[[84, 128], [100, 136], [116, 128], [90, 230], [110, 236], [100, 260]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r={3.4} /><path d={`M${x - 6} ${y + 6} Q${x} ${y + 2} ${x + 6} ${y + 6}`} /></g>)}</g>);
  } else if (slots.detail === "beading") {
    const dots: Pt[] = [];
    for (let i = 0; i < 46; i++) dots.push([80 + ((i * 37) % 40), 86 + ((i * 53) % 64)]);
    parts.push(<g key="bead" fill={accent}>{dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={0.9} />)}</g>);
  } else if (slots.detail === "lace") {
    const y = silhouette === "top" ? 200 : silhouette === "outerwear" || silhouette === "suit" ? 120 : hemY - 4;
    parts.push(<path key="lace" d={Array.from({ length: 12 }, (_, i) => `M${62 + i * 6.5} ${y} q3.25 6 6.5 0`).join(" ")} fill="none" stroke={isDark(color) ? "#efe7da" : "#ffffff"} strokeWidth={1.2} opacity={0.9} />);
  }

  return (
    <svg viewBox="0 0 200 400" role="img" aria-label={title} className={className}>
      {title && <title>{title}</title>}
      <defs><Pattern id={uid} kind={pattern} base={color} /></defs>
      {/* Croquis: a faint figure so the garment reads at the right scale. */}
      <g fill="none" stroke="var(--color-line, #d9d0c4)" strokeWidth={1}>
        <circle cx={100} cy={42} r={15} />
        <path d="M94 57 L94 70 M106 57 L106 70 M68 82 L50 215 M132 82 L150 215 M86 200 L84 385 M114 200 L116 385" />
      </g>
      {parts}
    </svg>
  );
}

/** Builds preview slots from an order's design snapshot. */
export function slotsFromSelections(selections: { previewSlot?: string | null; previewValue?: string | null }[]): PreviewSlots {
  const out: PreviewSlots = {};
  for (const s of selections) if (s.previewSlot && s.previewValue) out[s.previewSlot as keyof PreviewSlots] = s.previewValue;
  return out;
}
