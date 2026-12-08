import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { FontStoreService } from './font-store.service';
import { FontOption, StoredFont, TypeSizes, TypographyConfig } from './models';
import { StorageService, nowIso, uid } from './storage.service';

const CONFIGS_KEY = 'typography';
const ACTIVE_KEY = 'typography.active';
export const BOOT_TYPE_KEY = 'type.vars';
export const DEFAULT_TYPE_ID = 'typ_default';

export const SIZE_LIMITS: Record<keyof TypeSizes, { min: number; max: number; label: string }> = {
  title: { min: 28, max: 96, label: 'Título' },
  subtitle: { min: 16, max: 56, label: 'Subtítulo' },
  body: { min: 12, max: 22, label: 'Párrafo' },
};

export const MAX_FONT_BYTES = 6 * 1024 * 1024;

export const BUILTIN_FONTS: FontOption[] = [
  { id: 'space-grotesk', name: 'Space Grotesk', family: "'Space Grotesk Variable', 'Space Grotesk'", source: 'builtin' },
  { id: 'inter', name: 'Inter', family: "'Inter Variable', 'Inter'", source: 'builtin' },
  { id: 'arial', name: 'Arial', family: 'Arial, Helvetica', source: 'builtin' },
  { id: 'times', name: 'Times New Roman', family: "'Times New Roman', Times, serif", source: 'builtin' },
];

const FALLBACK = "system-ui, -apple-system, 'Segoe UI', sans-serif";

const SEED: TypographyConfig[] = [
  {
    id: DEFAULT_TYPE_ID, name: 'Predeterminada', displayFont: 'space-grotesk', bodyFont: 'inter',
    sizes: { title: 56, subtitle: 26, body: 16 },
    createdAt: '2026-01-15T12:00:00.000Z', updatedAt: '2026-01-15T12:00:00.000Z', locked: true,
  },
  {
    id: 'typ_classic', name: 'Clásica', displayFont: 'times', bodyFont: 'arial',
    sizes: { title: 52, subtitle: 26, body: 16 },
    createdAt: '2026-01-15T12:05:00.000Z', updatedAt: '2026-01-15T12:05:00.000Z',
  },
  {
    id: 'typ_editorial', name: 'Editorial Grande', displayFont: 'space-grotesk', bodyFont: 'space-grotesk',
    sizes: { title: 72, subtitle: 32, body: 17 },
    createdAt: '2026-01-15T12:10:00.000Z', updatedAt: '2026-01-15T12:10:00.000Z',
  },
];

export interface TypeDraft {
  displayFont: string;
  bodyFont: string;
  sizes: TypeSizes;
}

export function validateSizes(s: TypeSizes): Partial<Record<keyof TypeSizes, string>> {
  const errors: Partial<Record<keyof TypeSizes, string>> = {};
  for (const k of Object.keys(SIZE_LIMITS) as (keyof TypeSizes)[]) {
    const { min, max } = SIZE_LIMITS[k];
    const v = s[k];
    if (v == null || Number.isNaN(v)) errors[k] = 'Escribe un número.';
    else if (!Number.isInteger(v)) errors[k] = 'Usa números enteros.';
    else if (v < min || v > max) errors[k] = `Debe estar entre ${min} y ${max} px.`;
  }
  if (!errors.subtitle && !errors.title && s.subtitle >= s.title) errors.subtitle = 'Debe ser menor que el título.';
  if (!errors.body && !errors.subtitle && s.body >= s.subtitle) errors.body = 'Debe ser menor que el subtítulo.';
  return errors;
}

@Injectable({ providedIn: 'root' })
export class TypographyService {
  private storage = inject(StorageService);
  private store = inject(FontStoreService);
  private registered = new Map<string, string>();

  readonly configs = signal<TypographyConfig[]>(this.load());
  readonly activeId = signal<string>(this.storage.read(ACTIVE_KEY, DEFAULT_TYPE_ID));
  readonly uploads = signal<FontOption[]>([]);
  readonly fonts = computed<FontOption[]>(() => [...BUILTIN_FONTS, ...this.uploads()]);
  readonly storageReady = signal<boolean>(true);

  readonly active = computed(
    () => this.configs().find(c => c.id === this.activeId()) ?? this.configs()[0],
  );

  constructor() {
    if (!this.configs().some(c => c.id === this.activeId())) this.activeId.set(DEFAULT_TYPE_ID);
    this.loadUploads();

    effect(() => {
      const c = this.active();
      const vars = this.vars(c);
      const root = document.documentElement.style;
      for (const [k, v] of Object.entries(vars)) root.setProperty(k, v);
      this.storage.write(BOOT_TYPE_KEY, vars);
    });
  }

  // ------------------------------------------------------------------ fuentes
  private async loadUploads(): Promise<void> {
    this.storageReady.set(await this.store.available());
    const stored = await this.store.all();
    for (const f of stored) {
      try {
        await this.register(f);
      } catch {
        /* archivo dañado: se ignora */
      }
    }
    this.uploads.set(stored.filter(f => this.registered.has(f.id)).map(toOption).sort((a, b) => a.name.localeCompare(b.name)));
  }

  private async register(f: Pick<StoredFont, 'id' | 'data'>): Promise<string> {
    const existing = this.registered.get(f.id);
    if (existing) return existing;
    const family = familyFor(f.id);
    const face = new FontFace(family, f.data.slice(0));
    await face.load(); // lanza error si no es una fuente válida
    document.fonts.add(face);
    this.registered.set(f.id, family);
    return family;
  }

  fontById(id: string): FontOption {
    return this.fonts().find(f => f.id === id) ?? BUILTIN_FONTS[0];
  }

  /** Pila CSS lista para usar en font-family. */
  stack(id: string): string {
    return `${this.fontById(id).family}, ${FALLBACK}`;
  }

  /**
   * Valida, registra (FontFace) y guarda en IndexedDB un archivo .ttf.
   * La fuente queda disponible de inmediato para previsualizar.
   */
  async upload(file: File): Promise<FontOption> {
    if (!/\.ttf$/i.test(file.name)) throw new Error('Solo se aceptan archivos con extensión .ttf.');
    if (file.size > MAX_FONT_BYTES) throw new Error('El archivo supera el límite de 6 MB.');
    const data = await file.arrayBuffer();
    const id = uid('fnt');
    try {
      await this.register({ id, data });
    } catch {
      throw new Error('El archivo no es una fuente TrueType válida.');
    }
    const stored: StoredFont = {
      id,
      name: prettyName(file.name),
      fileName: file.name,
      size: file.size,
      data,
      createdAt: nowIso(),
    };
    try {
      await this.store.put(stored);
    } catch {
      this.storageReady.set(false);
    }
    const opt = toOption(stored);
    this.uploads.update(list => [...list, opt].sort((a, b) => a.name.localeCompare(b.name)));
    return opt;
  }

  fontInUse(id: string): TypographyConfig[] {
    return this.configs().filter(c => c.displayFont === id || c.bodyFont === id);
  }

  async deleteFont(id: string): Promise<boolean> {
    if (this.fontInUse(id).length) return false;
    await this.store.delete(id);
    this.uploads.update(list => list.filter(f => f.id !== id));
    return true;
  }

  // ------------------------------------------------------------------ configuraciones
  vars(c: TypeDraft): Record<string, string> {
    return {
      '--font-display': this.stack(c.displayFont),
      '--font-body': this.stack(c.bodyFont),
      '--fs-title': c.sizes.title + 'px',
      '--fs-subtitle': c.sizes.subtitle + 'px',
      '--fs-body': c.sizes.body + 'px',
    };
  }

  private load(): TypographyConfig[] {
    const stored = this.storage.read<TypographyConfig[] | null>(CONFIGS_KEY, null);
    if (!stored || !stored.length) return SEED.map(c => ({ ...c, sizes: { ...c.sizes } }));
    return stored.some(c => c.id === DEFAULT_TYPE_ID) ? stored : [SEED[0], ...stored];
  }

  private persist(list: TypographyConfig[]): void {
    this.configs.set(list);
    this.storage.write(CONFIGS_KEY, list);
  }

  nameTaken(name: string, exceptId?: string | null): boolean {
    const n = name.trim().toLowerCase();
    return this.configs().some(c => c.name.toLowerCase() === n && c.id !== exceptId);
  }

  create(name: string, d: TypeDraft): TypographyConfig {
    const c: TypographyConfig = {
      id: uid('typ'), name: name.trim(), displayFont: d.displayFont, bodyFont: d.bodyFont,
      sizes: { ...d.sizes }, createdAt: nowIso(), updatedAt: nowIso(),
    };
    this.persist([c, ...this.configs()]);
    return c;
  }

  update(id: string, name: string, d: TypeDraft): void {
    this.persist(
      this.configs().map(c =>
        c.id === id
          ? { ...c, name: name.trim(), displayFont: d.displayFont, bodyFont: d.bodyFont, sizes: { ...d.sizes }, updatedAt: nowIso() }
          : c,
      ),
    );
  }

  apply(id: string): void {
    if (!this.configs().some(c => c.id === id)) return;
    this.activeId.set(id);
    this.storage.write(ACTIVE_KEY, id);
  }

  remove(id: string, replacementId?: string): boolean {
    const target = this.configs().find(c => c.id === id);
    if (!target || target.locked) return false;
    if (id === this.activeId()) {
      if (!replacementId || replacementId === id || !this.configs().some(c => c.id === replacementId)) return false;
      this.apply(replacementId);
    }
    this.persist(this.configs().filter(c => c.id !== id));
    return true;
  }
}

const familyFor = (id: string) => `odc-${id}`;

function toOption(f: StoredFont): FontOption {
  return { id: f.id, name: f.name, family: `'${familyFor(f.id)}'`, source: 'upload', fileName: f.fileName, size: f.size };
}

function prettyName(fileName: string): string {
  return fileName
    .replace(/\.ttf$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
}
