/* =====================================================================
   UTILIDADES DE COLOR
   Funciones matemáticas puras (no dependen de Angular):
   · convertir colores entre formatos (#hex, RGB, HSL, Lab);
   · medir el contraste entre dos colores según la norma WCAG 2.2;
   · simular cómo ve los colores una persona con daltonismo.
   ===================================================================== */

type Rgb = [number, number, number];

const PATRON_HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Ordena un color: "#abc", "abc" o "#AABBCC" pasan a "#aabbcc". Si no es válido devuelve null. */
export function normalizarHex(valor: string): string | null {
  const coincidencia = PATRON_HEX.exec(String(valor).trim());
  if (!coincidencia) return null;
  let hex = coincidencia[1].toLowerCase();
  if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
  return '#' + hex;
}

/** "#ff8800" → [255, 136, 0] */
function hexARgb(hex: string): Rgb {
  const numero = parseInt((normalizarHex(hex) ?? '#000000').slice(1), 16);
  return [(numero >> 16) & 255, (numero >> 8) & 255, numero & 255];
}

/** [255, 136, 0] → "#ff8800" */
function rgbAHex(rgb: Rgb): string {
  return '#' + rgb.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
}

/* Conversión entre el valor de pantalla (sRGB) y la luz real (RGB lineal). */
const aLineal = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
};
const aPantalla = (v: number) => {
  const c = v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  return c * 255;
};

/* ------------------------------------------------------------ contraste (WCAG) */

/** Luminosidad percibida de un color (0 = negro, 1 = blanco), según WCAG. */
export function luminancia(hex: string): number {
  const [r, g, b] = hexARgb(hex).map(aLineal);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste entre dos colores: de 1 (iguales) a 21 (negro sobre blanco). */
export function contraste(a: string, b: string): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
}

/** De varios colores candidatos, el que más se lee sobre el fondo dado. */
export function mejorTinta(fondo: string, candidatos: string[]): string {
  return candidatos.reduce((mejor, c) => (contraste(c, fondo) > contraste(mejor, fondo) ? c : mejor));
}

/** 'texto' = letras normales (mínimo 4.5:1); 'ui' = bordes, iconos y botones (mínimo 3:1). */
export type TipoContraste = 'texto' | 'ui';

const MINIMO_WCAG: Record<TipoContraste, number> = { texto: 4.5, ui: 3 };

/** ¿El contraste alcanza el mínimo de la norma? */
export function cumpleContraste(relacion: number, tipo: TipoContraste): boolean {
  // Se corta a 2 decimales para no aprobar 4.499 como si fuera 4.5
  return Math.floor(relacion * 100) / 100 >= MINIMO_WCAG[tipo];
}

/** 4.5123 → "4.51:1" */
export function formatoContraste(relacion: number): string {
  return (Math.floor(relacion * 100) / 100).toFixed(2) + ':1';
}

/* ------------------------------------------------------------ daltonismo */

export type ModoVision = 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia';

export const MODOS_VISION: { id: ModoVision; etiqueta: string; corto: string }[] = [
  { id: 'normal', etiqueta: 'Visión normal', corto: 'Normal' },
  { id: 'protanopia', etiqueta: 'Protanopia', corto: 'Protan' },
  { id: 'deuteranopia', etiqueta: 'Deuteranopia', corto: 'Deutan' },
  { id: 'tritanopia', etiqueta: 'Tritanopia', corto: 'Tritan' },
];

/** Matrices de Machado, Oliveira y Fernandes (2009): transforman un color al que vería cada tipo de daltonismo. */
const MATRICES: Record<Exclude<ModoVision, 'normal'>, number[]> = {
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
};

/** Color tal como lo vería una persona con el tipo de daltonismo indicado. */
export function simularDaltonismo(hex: string, modo: ModoVision): string {
  if (modo === 'normal') return normalizarHex(hex) ?? hex;
  const m = MATRICES[modo];
  const [r, g, b] = hexARgb(hex).map(aLineal);
  const resultado = [
    m[0] * r + m[1] * g + m[2] * b,
    m[3] * r + m[4] * g + m[5] * b,
    m[6] * r + m[7] * g + m[8] * b,
  ].map(v => aPantalla(Math.min(1, Math.max(0, v)))) as Rgb;
  return rgbAHex(resultado);
}

/** La misma matriz, escrita como la necesita el filtro SVG <feColorMatrix>. */
export function matrizFiltroSvg(modo: Exclude<ModoVision, 'normal'>): string {
  const m = MATRICES[modo];
  return [
    m[0], m[1], m[2], 0, 0,
    m[3], m[4], m[5], 0, 0,
    m[6], m[7], m[8], 0, 0,
    0, 0, 0, 1, 0,
  ].join(' ');
}

/* ------------------------------------------------------------ HSL (tono, saturación, luminosidad) */

/** "#ff0000" → [0, 1, 0.5]  (tono en grados, saturación y luminosidad de 0 a 1) */
export function hexAHsl(hex: string): [number, number, number] {
  const [r, g, b] = hexARgb(hex).map(v => v / 255);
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

/** [0, 1, 0.5] → "#ff0000" */
export function hslAHex([h, s, l]: [number, number, number]): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbAHex([f(0) * 255, f(8) * 255, f(4) * 255]);
}

/**
 * Busca el color más parecido a `color` (mismo tono, otra luminosidad)
 * que tenga suficiente contraste con todos los fondos. Si no hay ninguno, devuelve null.
 */
export function corregirContraste(color: string, fondos: string[], minimo: number): string | null {
  const sirve = (c: string) => fondos.every(f => cumpleContraste(contraste(c, f), minimo === 4.5 ? 'texto' : 'ui'));
  if (sirve(color)) return color;
  const [h, s, l] = hexAHsl(color);
  for (let paso = 0.01; paso <= 1; paso += 0.01) {
    for (const direccion of [1, -1]) {
      const nuevaL = l + paso * direccion;
      if (nuevaL < 0 || nuevaL > 1) continue;
      const candidato = hslAHex([h, s, nuevaL]);
      if (sirve(candidato)) return candidato;
    }
  }
  return null;
}

/* ------------------------------------------------------------ Lab (diferencia de color como la percibe el ojo) */

export type Lab = [number, number, number];

export function hexALab(hex: string): Lab {
  const [r, g, b] = hexARgb(hex).map(aLineal);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/** Diferencia total entre dos colores: menos de 2 no se nota, más de 20 se ven claramente distintos. */
export function diferenciaColor(a: Lab, b: Lab): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Diferencia solo de tono (sin contar si uno es más claro que el otro). */
export function diferenciaTono(a: Lab, b: Lab): number {
  return Math.hypot(a[1] - b[1], a[2] - b[2]);
}

/* ------------------------------------------------------------ otras */

/** Mezcla dos colores: t = 0 devuelve `a`, t = 1 devuelve `b`. */
export function mezclar(a: string, b: string, t: number): string {
  const [x, y] = [hexARgb(a), hexARgb(b)];
  return rgbAHex([0, 1, 2].map(i => x[i] + (y[i] - x[i]) * t) as Rgb);
}

/** Nombre aproximado del color en español ("azul", "naranja"...), para los mensajes. */
export function nombreColor(hex: string): string {
  const [h, s, l] = hexAHsl(hex);
  if (l < 0.1) return 'negro';
  if (l > 0.94) return 'blanco';
  if (s < 0.14) return 'gris';
  const nombres: [number, string][] = [
    [12, 'rojo'], [40, 'naranja'], [65, 'amarillo'], [85, 'lima'], [150, 'verde'], [185, 'turquesa'],
    [205, 'cian'], [245, 'azul'], [275, 'índigo'], [300, 'violeta'], [330, 'magenta'], [350, 'rosa'], [361, 'rojo'],
  ];
  const base = nombres.find(([hasta]) => h < hasta)![1];
  if (base === 'naranja' && l < 0.32) return 'marrón';
  return base;
}
