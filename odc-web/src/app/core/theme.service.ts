import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { ContrastKind, bestInk, contrastRatio, fixContrast, hexToHsl, hslToHex, luminance, mixHex, passes } from './color';
import { ColorRole, Palette, PaletteColors } from './models';
import { StorageService, nowIso, uid } from './storage.service';

const PALETTES_KEY = 'palettes';
const ACTIVE_KEY = 'palette.active';
const NIGHT_KEY = 'night';
/** Variables ya calculadas: las lee el script de index.html antes de que arranque Angular. */
export const BOOT_VARS_KEY = 'theme.vars';

export const DEFAULT_PALETTE_ID = 'pal_space_cadet';

const SEED: Palette[] = [
  {
    id: DEFAULT_PALETTE_ID,
    name: 'Space Cadet',
    colors: { bg: '#1e223d', surface: '#2a2f52', text: '#e6d5b7', accent: '#f54f1b', muted: '#aeb0c8' },
    createdAt: '2026-01-15T12:00:00.000Z',
    updatedAt: '2026-01-15T12:00:00.000Z',
    locked: true,
  },
  {
    id: 'pal_fever',
    name: 'Fever',
    colors: { bg: '#0a0807', surface: '#1d1512', text: '#fcf5af', accent: '#e44f0a', muted: '#f0a533' },
    createdAt: '2026-01-15T12:05:00.000Z',
    updatedAt: '2026-01-15T12:05:00.000Z',
  },
  {
    id: 'pal_graphite',
    name: 'Grafito',
    colors: { bg: '#0b0d10', surface: '#191e24', text: '#f2f3f0', accent: '#d7ff3f', muted: '#89939f' },
    createdAt: '2026-01-15T12:10:00.000Z',
    updatedAt: '2026-01-15T12:10:00.000Z',
  },
];

/**
 * Versión diurna (clara) de una paleta: conserva su tono y su acento, invierte la luminosidad
 * y corrige el contraste para seguir cumpliendo WCAG AA.
 */
export function dayVariant(c: PaletteColors): PaletteColors {
  const [h, s] = hexToHsl(c.bg);
  const sat = Math.min(s, 0.35);
  const bg = hslToHex([h, sat, 0.96]);
  const surface = '#ffffff';
  const text = luminance(c.bg) < 0.2 ? c.bg : hslToHex([h, sat, 0.14]);
  const accent = fixContrast(c.accent, [bg, surface], 3) ?? c.accent;
  const muted = fixContrast(hslToHex([h, sat, 0.42]), [bg, surface], 4.5) ?? text;
  return { bg, surface, text, accent, muted };
}

/* ---------------------------------------------------------------------
   Modo oscuro (guía de PaletaColor Pro / Material Design):
   · nunca negro puro: el fondo base no baja de #121212;
   · elevación con luminosidad: la superficie es el fondo + 5–9 % de blanco;
   · texto principal ≈ 87 %: contraste máximo ~15.8:1, sin el halo del 21:1;
   · acentos muy saturados se desaturan un 10–20 % y se aclaran si hace falta;
   · todo sigue cumpliendo WCAG AA (4.5:1 texto, 3:1 componentes).
   --------------------------------------------------------------------- */
const DARK_BG_MIN_L = 0.071; // luminosidad HSL de #121212
const DARK_BG_MAX_L = 0.22;
const DARK_TEXT_MAX_RATIO = 15.8;

export interface NightNote { role: ColorRole; from: string; to: string; reason: string }

/** Versión nocturna de una paleta y la lista de ajustes que se le aplicaron. */
export function nightAdjust(c: PaletteColors): { colors: PaletteColors; notes: NightNote[] } {
  const notes: NightNote[] = [];
  const note = (role: ColorRole, to: string, reason: string) => {
    if (to.toLowerCase() !== c[role].toLowerCase()) notes.push({ role, from: c[role], to, reason });
    return to;
  };

  // Fondo: oscuro, pero nunca negro puro; si la paleta es clara se oscurece conservando el tono.
  const [bh, bs, bl] = hexToHsl(c.bg);
  let bg = c.bg;
  let bgReason = '';
  if (bl > 0.5) { bg = hslToHex([bh, Math.min(bs, 0.35), 0.1]); bgReason = 'Paleta clara: se oscurece.'; }
  else if (bl < DARK_BG_MIN_L) { bg = hslToHex([bh, bs, DARK_BG_MIN_L]); bgReason = 'Sin negro puro (mín. #121212).'; }
  else if (bl > DARK_BG_MAX_L) { bg = hslToHex([bh, bs, DARK_BG_MAX_L]); bgReason = 'Demasiado claro: se oscurece.'; }
  if (bs > 0.6 && hexToHsl(bg)[2] <= DARK_BG_MAX_L) { bg = hslToHex([bh, 0.45, hexToHsl(bg)[2]]); bgReason ||= 'Muy saturado: se apaga.'; }
  bg = note('bg', bg, bgReason);

  // Superficie: elevación por luminosidad (más clara que el fondo, sin pasarse).
  const [, , sl] = hexToHsl(c.surface);
  const bgL = hexToHsl(bg)[2];
  const surface = sl > bgL + 0.015 && sl < bgL + 0.2
    ? note('surface', c.surface, '')
    : note('surface', mixHex(bg, '#ffffff', 0.07), 'Más clara que el fondo (elevación).');

  // Texto principal: claro, legible y sin el contraste excesivo del blanco puro.
  let text = c.text;
  let textReason = '';
  if (luminance(text) < luminance(bg)) {
    const [th, ts] = hexToHsl(text);
    text = hslToHex([th, Math.min(ts, 0.25), 0.9]);
    textReason = 'Texto oscuro: se aclara.';
  }
  if (contrastRatio(text, bg) > DARK_TEXT_MAX_RATIO) {
    let t = 0;
    while (t < 0.5 && contrastRatio(mixHex(text, bg, t), bg) > DARK_TEXT_MAX_RATIO) t += 0.01;
    text = mixHex(text, bg, t);
    textReason ||= 'Suavizado al 87 % (sin halo).';
  }
  text = note('text', fixContrast(text, [bg, surface], 4.5) ?? text, textReason || 'Contraste mínimo 4.5:1.');

  // Acento: los colores muy saturados «queman» sobre fondos oscuros.
  const [ah, as, al] = hexToHsl(c.accent);
  let accent = as > 0.8 ? hslToHex([ah, as * 0.9, al]) : c.accent;
  accent = fixContrast(accent, [bg, surface], 3) ?? accent;
  accent = note('accent', accent, as > 0.8
    ? '−10 % de saturación.'
    : 'Aclarado (mín. 3:1).');

  // Texto secundario (≈ 60 %): legible sobre fondo y superficie.
  let muted = c.muted;
  if (luminance(muted) < luminance(bg)) {
    const [mh, ms] = hexToHsl(muted);
    muted = hslToHex([mh, Math.min(ms, 0.2), 0.68]);
  }
  muted = note('muted', fixContrast(muted, [bg, surface], 4.5) ?? muted, 'Contraste mínimo 4.5:1.');

  return { colors: { bg, surface, text, accent, muted }, notes };
}

export function nightVariant(c: PaletteColors): PaletteColors {
  return nightAdjust(c).colors;
}

export interface ContrastCheck {
  id: string;
  label: string;
  fg: string;
  bg: string;
  fgRole: string;
  bgRole: string;
  kind: ContrastKind;
  ratio: number;
  pass: boolean;
}

/** Todas las variables CSS que se derivan de los cinco colores. */
export function themeVars(c: PaletteColors): Record<string, string> {
  return {
    '--bg': c.bg,
    '--surface': c.surface,
    '--text': c.text,
    '--accent': c.accent,
    '--muted': c.muted,
    '--on-accent': accentInk(c),
  };
}

/** Color del texto sobre botones de acento: el de la paleta con más contraste. */
export function accentInk(c: PaletteColors): string {
  const fromPalette = bestInk(c.accent, [c.bg, c.text]);
  return contrastRatio(fromPalette, c.accent) >= 4.5 ? fromPalette : bestInk(c.accent, ['#000000', '#ffffff']);
}

/** Comprobaciones WCAG 2.2 AA de una paleta. */
export function auditPalette(c: PaletteColors): ContrastCheck[] {
  const ink = accentInk(c);
  const rows: Omit<ContrastCheck, 'ratio' | 'pass'>[] = [
    { id: 'text-bg', label: 'Texto principal sobre fondo', fg: c.text, bg: c.bg, fgRole: 'Texto', bgRole: 'Fondo', kind: 'text' },
    { id: 'text-surface', label: 'Texto principal sobre superficie', fg: c.text, bg: c.surface, fgRole: 'Texto', bgRole: 'Superficie', kind: 'text' },
    { id: 'muted-bg', label: 'Texto secundario sobre fondo', fg: c.muted, bg: c.bg, fgRole: 'Secundario', bgRole: 'Fondo', kind: 'text' },
    { id: 'muted-surface', label: 'Texto secundario sobre superficie', fg: c.muted, bg: c.surface, fgRole: 'Secundario', bgRole: 'Superficie', kind: 'text' },
    { id: 'ink-accent', label: 'Etiqueta de botón sobre acento', fg: ink, bg: c.accent, fgRole: 'Tinta', bgRole: 'Acento', kind: 'text' },
    { id: 'accent-bg', label: 'Acento sobre fondo (bordes, foco, iconos)', fg: c.accent, bg: c.bg, fgRole: 'Acento', bgRole: 'Fondo', kind: 'ui' },
    { id: 'accent-surface', label: 'Acento sobre superficie', fg: c.accent, bg: c.surface, fgRole: 'Acento', bgRole: 'Superficie', kind: 'ui' },
  ];
  return rows.map(r => {
    const ratio = contrastRatio(r.fg, r.bg);
    return { ...r, ratio, pass: passes(ratio, r.kind) };
  });
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private storage = inject(StorageService);

  readonly palettes = signal<Palette[]>(this.load());
  readonly activeId = signal<string>(this.storage.read(ACTIVE_KEY, DEFAULT_PALETTE_ID));
  /** Colores en prueba en toda la interfaz (botón "Previsualizar"), sin guardar. */
  readonly trial = signal<PaletteColors | null>(null);

  readonly active = computed(
    () => this.palettes().find(p => p.id === this.activeId()) ?? this.palettes()[0],
  );
  /** Modo nocturno: versión oscura ajustada a la guía. Desactivado: versión clara.
   *  Sin preferencia guardada se respeta la del sistema (prefers-color-scheme). */
  readonly night = signal<boolean>(
    this.storage.read(NIGHT_KEY, typeof matchMedia === 'function' ? !matchMedia('(prefers-color-scheme: light)').matches : true),
  );
  readonly effective = computed(() => this.forMode(this.active().colors));
  /** Lo que se ve en pantalla: la prueba temporal (si la hay) o la paleta activa, según el modo. */
  readonly applied = computed(() => this.forMode(this.trial() ?? this.active().colors));

  constructor() {
    if (!this.palettes().some(p => p.id === this.activeId())) this.activeId.set(DEFAULT_PALETTE_ID);

    effect(() => {
      const vars = themeVars(this.applied());
      const root = document.documentElement.style;
      for (const [k, v] of Object.entries(vars)) root.setProperty(k, v);
      // Modo oscuro: las imágenes bajan un 10 % de brillo para no deslumbrar.
      root.setProperty('--img-brightness', this.night() ? '.9' : '1');
      root.setProperty('color-scheme', luminance(vars['--bg']) < 0.4 ? 'dark' : 'light');
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', vars['--bg']);
    });

    effect(() => {
      // Solo la configuración guardada se recuerda al recargar (no la prueba temporal)
      this.storage.write(BOOT_VARS_KEY, { ...themeVars(this.effective()), '--img-brightness': this.night() ? '.9' : '1' });
    });
  }

  private load(): Palette[] {
    const stored = this.storage.read<Palette[] | null>(PALETTES_KEY, null);
    if (!stored || !stored.length) return SEED.map(p => ({ ...p, colors: { ...p.colors } }));
    // Garantiza que la paleta del sistema siempre exista
    return stored.some(p => p.id === DEFAULT_PALETTE_ID) ? stored : [SEED[0], ...stored];
  }

  private persist(list: Palette[]): void {
    this.palettes.set(list);
    this.storage.write(PALETTES_KEY, list);
  }

  /** Colores tal como se ven en el modo actual (nocturno: versión oscura de la guía; diurno: versión clara). */
  forMode(c: PaletteColors): PaletteColors {
    return this.night() ? nightVariant(c) : dayVariant(c);
  }

  toggleNight(): void {
    this.night.update(v => !v);
    this.storage.write(NIGHT_KEY, this.night());
  }

  nameTaken(name: string, exceptId?: string | null): boolean {
    const n = name.trim().toLowerCase();
    return this.palettes().some(p => p.name.toLowerCase() === n && p.id !== exceptId);
  }

  create(name: string, colors: PaletteColors): Palette {
    const p: Palette = { id: uid('pal'), name: name.trim(), colors: { ...colors }, createdAt: nowIso(), updatedAt: nowIso() };
    this.persist([p, ...this.palettes()]);
    return p;
  }

  update(id: string, name: string, colors: PaletteColors): void {
    this.persist(
      this.palettes().map(p => (p.id === id ? { ...p, name: name.trim(), colors: { ...colors }, updatedAt: nowIso() } : p)),
    );
  }

  duplicate(id: string): Palette | null {
    const src = this.palettes().find(p => p.id === id);
    if (!src) return null;
    let name = `${src.name} (copia)`;
    for (let i = 2; this.nameTaken(name); i++) name = `${src.name} (copia ${i})`;
    return this.create(name, src.colors);
  }

  apply(id: string): void {
    if (!this.palettes().some(p => p.id === id)) return;
    this.trial.set(null);
    this.activeId.set(id);
    this.storage.write(ACTIVE_KEY, id);
  }

  /** Elimina una paleta. Si está activa, exige una paleta de reemplazo válida. */
  remove(id: string, replacementId?: string): boolean {
    const target = this.palettes().find(p => p.id === id);
    if (!target || target.locked) return false;
    if (id === this.activeId()) {
      if (!replacementId || replacementId === id || !this.palettes().some(p => p.id === replacementId)) return false;
      this.apply(replacementId);
    }
    this.persist(this.palettes().filter(p => p.id !== id));
    return true;
  }
}
