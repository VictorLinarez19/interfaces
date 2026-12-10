/* =====================================================================
   Asesor de paletas: armonía según la teoría del color, daltonismo y
   contraste WCAG. Solo informa: la persona decide si guarda igualmente.
   ===================================================================== */
import {
  VISION_MODES, VisionMode, colorName, contrastRatio, deltaChroma, deltaE, formatRatio, hexToHsl, hexToLab, simulate,
} from './color';
import { COLOR_ROLES, ColorRole, PaletteColors } from './models';
import { auditPalette } from './theme.service';

export type AdviceKind = 'harmony' | 'vision' | 'contrast';
export type AdviceLevel = 'danger' | 'warn';

export interface Advice {
  id: string;
  kind: AdviceKind;
  level: AdviceLevel;
  title: string;
  detail: string;
  roles: ColorRole[];
  /** Colores implicados tal como se ven normalmente. */
  swatches: string[];
  /** Si es de daltonismo: cómo los vería esa persona. */
  simulated?: { mode: VisionMode; label: string; swatches: string[] };
}

const ROLE_LABEL = Object.fromEntries(COLOR_ROLES.map(r => [r.key, r.label.toLowerCase()])) as Record<ColorRole, string>;
const MODE_LABEL = Object.fromEntries(VISION_MODES.map(m => [m.id, m.label.toLowerCase()])) as Record<VisionMode, string>;

/** Distancia angular entre dos tonos (0–180°). */
const hueDistance = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

/** Color «intenso»: bastante saturado y de claridad media (ni casi negro ni casi blanco). */
const isVivid = (hex: string) => {
  const [, s, l] = hexToHsl(hex);
  return s >= 0.5 && l >= 0.25 && l <= 0.78;
};

/** Superficies grandes: un problema en ellas pesa más que en un acento. */
const LARGE: ColorRole[] = ['bg', 'surface'];

const SHORT: Record<ColorRole, string> = { bg: 'fondo', surface: 'superficie', text: 'texto', accent: 'acento', muted: 'texto secundario' };
/** «fondo y superficie», «fondo, superficie y acento». */
const list = (roles: ColorRole[]) => {
  const n = roles.map(r => SHORT[r]);
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}` : n[0] ?? '';
};

// ---------------------------------------------------------------- armonía
function harmony(c: PaletteColors): Advice[] {
  const out: Advice[] = [];
  const roles = COLOR_ROLES.map(r => r.key);

  for (let i = 0; i < roles.length; i++) {
    for (let j = i + 1; j < roles.length; j++) {
      const [a, b] = [roles[i], roles[j]];
      if (!isVivid(c[a]) || !isVivid(c[b])) continue;
      const dist = Math.round(hueDistance(hexToHsl(c[a])[0], hexToHsl(c[b])[0]));
      const large = LARGE.includes(a) || LARGE.includes(b);

      // Ni análogos (≤ 30°) ni triádicos (~120°) ni complementarios (~180°): tonos que compiten.
      if (dist > 32 && dist < 100) {
        out.push({
          id: `clash-${a}-${b}`, kind: 'harmony', level: large ? 'danger' : 'warn',
          title: `${cap(colorName(c[a]))} y ${colorName(c[b])} no combinan`,
          detail: `${cap(list([a, b]))}: compiten entre sí. Baja la saturación de uno.`,
          roles: [a, b], swatches: [c[a], c[b]],
        });
      } else if (dist >= 150 && contrastRatio(c[a], c[b]) < 1.6) {
        // Complementarios intensos con la misma claridad: el borde entre ambos «vibra».
        out.push({
          id: `vibrate-${a}-${b}`, kind: 'harmony', level: 'danger',
          title: `${cap(colorName(c[a]))} y ${colorName(c[b])} vibran`,
          detail: `${cap(list([a, b]))}: igual de claros, cansan la vista. Oscurece uno.`,
          roles: [a, b], swatches: [c[a], c[b]],
        });
      }
    }
  }

  // Regla 60-30-10: el fondo debe ser neutro; la intensidad se reserva para el acento.
  const [, bs, bl] = hexToHsl(c.bg);
  if (bs >= 0.55 && bl >= 0.2 && bl <= 0.8) {
    out.push({
      id: 'bg-saturated', kind: 'harmony', level: 'warn',
      title: `Fondo ${colorName(c.bg)} demasiado saturado`,
      detail: 'Cansa la vista. Usa un tono más oscuro o apagado.',
      roles: ['bg'], swatches: [c.bg],
    });
  }

  // Más de dos colores intensos de tonos distintos.
  const vivid = roles.filter(r => isVivid(c[r]));
  const hues = vivid.map(r => hexToHsl(c[r])[0]);
  const distinct = hues.filter((h, i) => hues.slice(0, i).every(o => hueDistance(h, o) > 30));
  if (distinct.length > 2) {
    out.push({
      id: 'too-vivid', kind: 'harmony', level: 'warn',
      title: 'Demasiados colores intensos',
      detail: `${distinct.length} tonos saturados. Usa uno o dos; el resto, neutros.`,
      roles: vivid, swatches: vivid.map(r => c[r]),
    });
  }
  return out;
}

// ---------------------------------------------------------------- daltonismo
/** Pares que el usuario necesita distinguir, con el contraste mínimo que exige WCAG. */
const VISION_PAIRS: { a: ColorRole; b: ColorRole; min: number }[] = [
  { a: 'text', b: 'bg', min: 4.5 }, { a: 'text', b: 'surface', min: 4.5 },
  { a: 'muted', b: 'bg', min: 4.5 }, { a: 'muted', b: 'surface', min: 4.5 },
  { a: 'accent', b: 'bg', min: 3 }, { a: 'accent', b: 'surface', min: 3 },
  { a: 'accent', b: 'muted', min: 3 }, { a: 'surface', b: 'bg', min: 3 },
];

function vision(c: PaletteColors): Advice[] {
  const out: Advice[] = [];
  for (const { a, b, min } of VISION_PAIRS) {
    const [la, lb] = [hexToLab(c[a]), hexToLab(c[b])];
    const normalDE = deltaE(la, lb);
    const normalAB = deltaChroma(la, lb);
    if (normalAB < 30) continue; // ya se distinguen sobre todo por claridad: el daltonismo no cambia mucho
    const ratio = contrastRatio(c[a], c[b]);

    // El modo en el que el par se confunde más.
    let worst: { mode: VisionMode; de: number; ab: number; sa: string; sb: string } | null = null;
    for (const mode of ['protanopia', 'deuteranopia', 'tritanopia'] as VisionMode[]) {
      const [sa, sb] = [simulate(c[a], mode), simulate(c[b], mode)];
      const [A, B] = [hexToLab(sa), hexToLab(sb)];
      const de = deltaE(A, B);
      if (!worst || de < worst.de) worst = { mode, de, ab: deltaChroma(A, B), sa, sb };
    }
    if (!worst) continue;
    const base = {
      kind: 'vision' as const, roles: [a, b], swatches: [c[a], c[b]],
      simulated: { mode: worst.mode, label: `Así lo ven`, swatches: [worst.sa, worst.sb] },
    };

    if (normalDE >= 30 && worst.de < 20) {
      out.push({
        ...base, id: `cvd-${a}-${b}`, level: 'danger',
        title: `Con ${MODE_LABEL[worst.mode]} no se distinguen`,
        detail: `${cap(list([a, b]))} se ven iguales. Cambia la claridad de uno.`,
      });
    } else if (worst.ab < normalAB * 0.5 && chroma(la) >= 20 && chroma(lb) >= 20) {
      // Solo si ambos tienen color: entre un neutro y un color la diferencia ya es de claridad.
      const enough = ratio >= min;
      out.push({
        ...base, id: `cvd-hue-${a}-${b}`, level: enough ? 'warn' : 'danger',
        title: enough ? `Con ${MODE_LABEL[worst.mode]} pierden el tono` : `Con ${MODE_LABEL[worst.mode]} casi no se distinguen`,
        detail: `${cap(list([a, b]))} se ven del mismo tono` + (enough ? '.' : '. Aclara u oscurece uno.'),
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------- contraste
function contrast(c: PaletteColors): Advice[] {
  return auditPalette(c).filter(r => !r.pass).map(r => ({
    id: `wcag-${r.id}`, kind: 'contrast', level: 'danger',
    title: `Poco contraste: ${r.label.toLowerCase().replace(/ \(.*\)$/, '')}`,
    detail: `${formatRatio(r.ratio)} (mínimo ${r.kind === 'text' ? '4.5' : '3'}:1).`,
    roles: roleOf(r.fgRole, r.bgRole), swatches: [r.fg, r.bg],
  }));
}

const ROLE_BY_AUDIT: Record<string, ColorRole> = { Texto: 'text', Fondo: 'bg', Superficie: 'surface', Secundario: 'muted', Acento: 'accent' };
const roleOf = (...names: string[]) => names.map(n => ROLE_BY_AUDIT[n]).filter((r): r is ColorRole => !!r);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const chroma = (l: [number, number, number]) => Math.hypot(l[1], l[2]);

/** Todas las advertencias de una paleta: primero las graves. */
export function analyzePalette(c: PaletteColors): Advice[] {
  // Un mismo problema entre colores iguales en varios roles se muestra una sola vez.
  const merged = new Map<string, Advice>();
  for (const a of [...harmony(c), ...vision(c), ...contrast(c)]) {
    const prev = merged.get(a.title);
    if (!prev) { merged.set(a.title, { ...a, roles: [...a.roles], swatches: [...a.swatches] }); continue; }
    for (const r of a.roles) if (!prev.roles.includes(r)) { prev.roles.push(r); prev.swatches.push(c[r]); }
    if (a.level === 'danger') prev.level = 'danger';
    prev.detail = prev.detail.replace(/^[^:]+:/, `${cap(list(prev.roles))}:`);
  }
  return [...merged.values()].sort((x, y) => (x.level === y.level ? 0 : x.level === 'danger' ? -1 : 1));
}
