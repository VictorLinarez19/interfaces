import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { ContrastKind, bestInk, contrastRatio, fixContrast, hexToHsl, hslToHex, luminance, passes } from './color';
import { Palette, PaletteColors } from './models';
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
  /** Modo nocturno: la paleta tal cual. Desactivado: su versión clara. */
  readonly night = signal<boolean>(this.storage.read(NIGHT_KEY, true));
  readonly effective = computed(() => this.forMode(this.active().colors));
  /** Lo que se ve en pantalla: la prueba temporal (si la hay) o la paleta activa, según el modo. */
  readonly applied = computed(() => this.forMode(this.trial() ?? this.active().colors));

  constructor() {
    if (!this.palettes().some(p => p.id === this.activeId())) this.activeId.set(DEFAULT_PALETTE_ID);

    effect(() => {
      const vars = themeVars(this.applied());
      const root = document.documentElement.style;
      for (const [k, v] of Object.entries(vars)) root.setProperty(k, v);
      root.setProperty('color-scheme', luminance(vars['--bg']) < 0.4 ? 'dark' : 'light');
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', vars['--bg']);
    });

    effect(() => {
      // Solo la configuración guardada se recuerda al recargar (no la prueba temporal)
      this.storage.write(BOOT_VARS_KEY, themeVars(this.effective()));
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

  /** Colores tal como se ven en el modo actual (nocturno: tal cual; diurno: versión clara). */
  forMode(c: PaletteColors): PaletteColors {
    return this.night() ? c : dayVariant(c);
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
