/* =====================================================================
   Utilidades de color: conversión, contraste WCAG 2.2 y simulación
   de deficiencias de visión cromática (Machado, Oliveira & Fernandes, 2009).
   ===================================================================== */

export type Rgb = [number, number, number];

const HEX_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Normaliza "#abc", "abc" o "#AABBCC" a "#aabbcc". Devuelve null si no es válido. */
export function normalizeHex(value: string): string | null {
  const m = HEX_RE.exec(String(value).trim());
  if (!m) return null;
  let h = m[1].toLowerCase();
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  return '#' + h;
}

export function hexToRgb(hex: string): Rgb {
  const h = (normalizeHex(hex) ?? '#000000').slice(1);
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(rgb: Rgb): string {
  return '#' + rgb.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
}

const toLinear = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
};
const toSrgb = (v: number) => {
  const c = v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  return c * 255;
};

/** Luminancia relativa según WCAG. */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Relación de contraste WCAG entre dos colores (1 a 21). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** De una lista de candidatos, el que más contrasta con el fondo dado. */
export function bestInk(background: string, candidates: string[]): string {
  return candidates.reduce((best, c) => (contrastRatio(c, background) > contrastRatio(best, background) ? c : best));
}

// ---------------------------------------------------------------------
// WCAG 2.2 AA
// ---------------------------------------------------------------------
export type ContrastKind = 'text' | 'large' | 'ui';

export const WCAG_MIN: Record<ContrastKind, number> = { text: 4.5, large: 3, ui: 3 };

export const KIND_LABEL: Record<ContrastKind, string> = {
  text: 'Texto normal · 4.5:1',
  large: 'Texto grande · 3:1',
  ui: 'Componente UI · 3:1',
};

export function passes(ratio: number, kind: ContrastKind): boolean {
  // Se redondea a 2 decimales para no aprobar 4.499 como 4.5
  return Math.floor(ratio * 100) / 100 >= WCAG_MIN[kind];
}

export function formatRatio(ratio: number): string {
  return (Math.floor(ratio * 100) / 100).toFixed(2) + ':1';
}

// ---------------------------------------------------------------------
// Simulación de daltonismo (dicromacia, severidad 1.0)
// Matrices de Machado et al. 2009, aplicadas en RGB lineal.
// ---------------------------------------------------------------------
export type VisionMode = 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia';

export const VISION_MODES: { id: VisionMode; label: string; short: string; detail: string }[] = [
  { id: 'normal', label: 'Visión normal', short: 'Normal', detail: 'Tricromacia' },
  { id: 'protanopia', label: 'Protanopia', short: 'Protan', detail: 'Sin conos L (rojo)' },
  { id: 'deuteranopia', label: 'Deuteranopia', short: 'Deutan', detail: 'Sin conos M (verde)' },
  { id: 'tritanopia', label: 'Tritanopia', short: 'Tritan', detail: 'Sin conos S (azul)' },
];

export const CVD_MATRICES: Record<Exclude<VisionMode, 'normal'>, number[]> = {
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
};

/** Color tal como lo percibiría una persona con la deficiencia indicada. */
export function simulate(hex: string, mode: VisionMode): string {
  if (mode === 'normal') return normalizeHex(hex) ?? hex;
  const m = CVD_MATRICES[mode];
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  const out: Rgb = [
    m[0] * r + m[1] * g + m[2] * b,
    m[3] * r + m[4] * g + m[5] * b,
    m[6] * r + m[7] * g + m[8] * b,
  ].map(v => toSrgb(Math.min(1, Math.max(0, v)))) as Rgb;
  return rgbToHex(out);
}

/** Valores de feColorMatrix (4x5) para el filtro SVG. */
export function feMatrix(mode: Exclude<VisionMode, 'normal'>): string {
  const m = CVD_MATRICES[mode];
  return [
    m[0], m[1], m[2], 0, 0,
    m[3], m[4], m[5], 0, 0,
    m[6], m[7], m[8], 0, 0,
    0, 0, 0, 1, 0,
  ].join(' ');
}

// ---------------------------------------------------------------------
// HSL y corrección automática de contraste
// ---------------------------------------------------------------------
export function hexToHsl(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map(v => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

export function hslToHex([h, s, l]: [number, number, number]): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex([f(0) * 255, f(8) * 255, f(4) * 255]);
}

/**
 * Propone el color más cercano a `fg` (mismo tono y saturación, otra luminosidad)
 * que cumple el contraste mínimo contra todos los fondos dados.
 */
export function fixContrast(fg: string, backgrounds: string[], min: number): string | null {
  const ok = (c: string) => backgrounds.every(b => passes(contrastRatio(c, b), min === 4.5 ? 'text' : 'ui'));
  if (ok(fg)) return fg;
  const [h, s, l] = hexToHsl(fg);
  for (let step = 0.01; step <= 1; step += 0.01) {
    for (const dir of [1, -1]) {
      const nl = l + step * dir;
      if (nl < 0 || nl > 1) continue;
      const c = hslToHex([h, s, nl]);
      if (ok(c)) return c;
    }
  }
  return null;
}

// ---------------------------------------------------------------------
// CIELAB (D65) y diferencia de color perceptual
// ---------------------------------------------------------------------
export type Lab = [number, number, number];

export function hexToLab(hex: string): Lab {
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/** Diferencia de color ΔE (CIE76): < 2 imperceptible, > 20 claramente distinto. */
export function deltaE(a: Lab, b: Lab): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Diferencia solo de tono/croma (plano a*b*), sin la claridad. */
export function deltaChroma(a: Lab, b: Lab): number {
  return Math.hypot(a[1] - b[1], a[2] - b[2]);
}

/** Mezcla lineal en sRGB, equivalente a `color-mix(in srgb, a, b t)`. */
export function mixHex(a: string, b: string, t: number): string {
  const [x, y] = [hexToRgb(a), hexToRgb(b)];
  return rgbToHex([0, 1, 2].map(i => x[i] + (y[i] - x[i]) * t) as Rgb);
}

/** Nombre aproximado del color en español, para los mensajes. */
export function colorName(hex: string): string {
  const [h, s, l] = hexToHsl(hex);
  if (l < 0.1) return 'negro';
  if (l > 0.94) return 'blanco';
  if (s < 0.14) return 'gris';
  const names: [number, string][] = [
    [12, 'rojo'], [40, 'naranja'], [65, 'amarillo'], [85, 'lima'], [150, 'verde'], [185, 'turquesa'],
    [205, 'cian'], [245, 'azul'], [275, 'índigo'], [300, 'violeta'], [330, 'magenta'], [350, 'rosa'], [361, 'rojo'],
  ];
  const base = names.find(([max]) => h < max)![1];
  if (base === 'naranja' && l < 0.32) return 'marrón';
  return base;
}
