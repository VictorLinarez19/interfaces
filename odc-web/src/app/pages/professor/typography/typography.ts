import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FontOption, TypeSizes, TypographyConfig } from '../../../core/models';
import { ToastService } from '../../../core/toast.service';
import { MAX_FONT_BYTES, SIZE_LIMITS, TypographyService, validateSizes } from '../../../core/typography.service';
import { Alternative, ConfirmDelete } from '../../../shared/confirm-delete';
import { Icon } from '../../../shared/icon';
import { LandingPreview, PreviewFonts } from '../../../shared/landing-preview';

type Pane = 'form' | 'preview';
type SizeKey = keyof TypeSizes;

@Component({
  selector: 'app-typography',
  imports: [Icon, ConfirmDelete, DatePipe, LandingPreview],
  host: { '(document:keydown.escape)': 'drawer.set(false)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './typography.html',
  styleUrls: ['../config-layout.css', './typography.css'],
})
export class Typography {
  protected type = inject(TypographyService);
  private toast = inject(ToastService);

  protected limits = SIZE_LIMITS;
  protected sizeKeys: SizeKey[] = ['title', 'subtitle', 'body'];
  protected maxMb = MAX_FONT_BYTES / 1024 / 1024;

  // ------------------------------------------------------------- formulario
  protected editingId = signal<string | null>(null);
  protected name = signal('');
  protected displayFont = signal(this.type.active().displayFont);
  protected bodyFont = signal(this.type.active().bodyFont);
  protected sizes = signal<TypeSizes>({ ...this.type.active().sizes });
  protected nameError = signal<string | null>(null);
  protected applyOnSave = signal(false);
  protected submitted = signal(false);

  protected uploading = signal(false);
  protected uploadError = signal<string | null>(null);
  protected dragging = signal(false);
  protected lastUpload = signal<FontOption | null>(null);

  protected pane = signal<Pane>('form');
  /** Panel lateral de configuraciones guardadas. */
  protected drawer = signal(false);
  protected deleteTarget = signal<TypographyConfig | null>(null);

  protected editing = computed(() => this.type.configs().find(c => c.id === this.editingId()) ?? null);
  protected sizeErrors = computed(() => validateSizes(this.sizes()));
  protected hasSizeErrors = computed(() => Object.keys(this.sizeErrors()).length > 0);

  protected builtins = computed(() => this.type.fonts().filter(f => f.source === 'builtin'));
  protected uploads = computed(() => this.type.fonts().filter(f => f.source === 'upload'));

  protected displayStack = computed(() => this.type.stack(this.displayFont()));
  protected bodyStack = computed(() => this.type.stack(this.bodyFont()));
  protected displayName = computed(() => this.type.fontById(this.displayFont()).name);
  protected bodyName = computed(() => this.type.fontById(this.bodyFont()).name);

  /** Tamaños seguros para la vista previa (aunque el campo tenga un valor fuera de rango). */
  protected previewFonts = computed<PreviewFonts>(() => ({
    display: this.displayStack(),
    body: this.bodyStack(),
    sizes: this.previewSizes(),
  }));

  protected previewSizes = computed(() => {
    const s = this.sizes();
    const safe = (k: SizeKey) => {
      const v = s[k];
      return Number.isFinite(v) ? Math.min(SIZE_LIMITS[k].max, Math.max(SIZE_LIMITS[k].min, v)) : SIZE_LIMITS[k].min;
    };
    return { title: safe('title'), subtitle: safe('subtitle'), body: safe('body') };
  });

  protected dirty = computed(() => {
    const base = this.editing() ?? this.type.active();
    const s = this.sizes();
    return (
      base.displayFont !== this.displayFont() || base.bodyFont !== this.bodyFont() ||
      base.sizes.title !== s.title || base.sizes.subtitle !== s.subtitle || base.sizes.body !== s.body ||
      (!!this.editing() && this.name().trim() !== this.editing()!.name)
    );
  });

  protected deleteAlternatives = computed<Alternative[]>(() => {
    const t = this.deleteTarget();
    if (!t) return [];
    return this.type.configs()
      .filter(c => c.id !== t.id)
      .map(c => ({ id: c.id, name: c.name, note: `${this.type.fontById(c.displayFont).name} · ${c.sizes.title}/${c.sizes.subtitle}/${c.sizes.body}` }));
  });

  // ------------------------------------------------------------- fuentes
  protected async onFile(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (file) await this.handleFile(file);
  }

  protected async onDrop(e: DragEvent): Promise<void> {
    e.preventDefault();
    this.dragging.set(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) await this.handleFile(file);
  }

  private async handleFile(file: File): Promise<void> {
    this.uploadError.set(null);
    this.uploading.set(true);
    try {
      const font = await this.type.upload(file);
      this.displayFont.set(font.id); // se ve de inmediato en la vista previa
      this.lastUpload.set(font);
      this.toast.ok('Tipografía cargada', `«${font.name}» se aplicó a los títulos de la vista previa.`);
      if (!this.type.storageReady()) {
        this.toast.info('Guardado local no disponible', 'La fuente solo durará esta sesión.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo leer el archivo.';
      this.uploadError.set(msg);
      this.toast.error('No se pudo cargar la fuente', msg);
    } finally {
      this.uploading.set(false);
    }
  }

  protected async removeFont(f: FontOption): Promise<void> {
    const users = this.type.fontInUse(f.id);
    if (users.length) {
      this.toast.error('Fuente en uso', `La usa «${users[0].name}». Cambia esa configuración antes de borrarla.`);
      return;
    }
    if (this.displayFont() === f.id) this.displayFont.set('space-grotesk');
    if (this.bodyFont() === f.id) this.bodyFont.set('inter');
    await this.type.deleteFont(f.id);
    this.toast.ok('Fuente eliminada', `«${f.name}» se quitó del almacenamiento local.`);
  }

  protected inUse(id: string): boolean {
    return this.type.fontInUse(id).length > 0;
  }

  // ------------------------------------------------------------- tamaños
  protected setSize(k: SizeKey, raw: string): void {
    const v = raw === '' ? NaN : Number(raw);
    this.sizes.update(s => ({ ...s, [k]: v }));
  }

  protected bump(k: SizeKey, d: number): void {
    const { min, max } = SIZE_LIMITS[k];
    this.sizes.update(s => {
      const cur = Number.isFinite(s[k]) ? s[k] : min;
      return { ...s, [k]: Math.min(max, Math.max(min, Math.round(cur) + d)) };
    });
  }

  // ------------------------------------------------------------- guardar / editar
  private loadForm(c: { name: string; displayFont: string; bodyFont: string; sizes: TypeSizes }): void {
    this.name.set(c.name);
    this.displayFont.set(c.displayFont);
    this.bodyFont.set(c.bodyFont);
    this.sizes.set({ ...c.sizes });
    this.nameError.set(null);
    this.submitted.set(false);
    this.uploadError.set(null);
  }

  protected newConfig(): void {
    this.editingId.set(null);
    this.loadForm({ ...this.type.active(), name: '' });
  }

  protected edit(c: TypographyConfig): void {
    if (c.locked) return;
    this.editingId.set(c.id);
    this.loadForm(c);
    this.pane.set('form');
    this.drawer.set(false);
  }

  protected resetValues(): void {
    const base = this.editing() ?? this.type.active();
    this.loadForm({ ...base, name: this.name() });
  }

  protected onName(v: string): void {
    this.name.set(v);
    if (this.submitted()) this.validateName();
  }

  private validateName(): boolean {
    const n = this.name().trim();
    let err: string | null = null;
    if (!n) err = 'Escribe un nombre para la configuración.';
    else if (n.length < 3) err = 'El nombre debe tener al menos 3 caracteres.';
    else if (n.length > 40) err = 'Máximo 40 caracteres.';
    else if (this.type.nameTaken(n, this.editingId())) err = 'Ya existe una configuración con ese nombre.';
    this.nameError.set(err);
    return !err;
  }

  protected save(): void {
    this.submitted.set(true);
    const nameOk = this.validateName();
    if (!nameOk || this.hasSizeErrors()) {
      this.pane.set('form');
      this.toast.error('Revisa el formulario', !nameOk ? this.nameError()! : 'Hay tamaños fuera de rango.');
      return;
    }
    const draft = { displayFont: this.displayFont(), bodyFont: this.bodyFont(), sizes: this.sizes() };
    let id: string;
    const editing = this.editing();
    if (editing) {
      this.type.update(editing.id, this.name(), draft);
      id = editing.id;
      this.toast.ok('Configuración actualizada', `«${this.name().trim()}» se guardó correctamente.`);
    } else {
      id = this.type.create(this.name(), draft).id;
      this.toast.ok('Configuración guardada', `«${this.name().trim()}» se añadió al registro.`);
    }
    if (this.applyOnSave()) this.type.apply(id);
    this.editingId.set(id);
    this.submitted.set(false);
  }

  // ------------------------------------------------------------- registro
  protected apply(c: TypographyConfig): void {
    this.type.apply(c.id);
    this.editingId.set(null);
    this.loadForm({ ...c, name: '' });
    this.toast.ok('Tipografía aplicada', `«${c.name}» se refleja ahora en toda la interfaz.`);
  }

  protected askDelete(c: TypographyConfig): void {
    if (!c.locked) this.deleteTarget.set(c);
  }

  protected confirmDelete(replacementId: string | null): void {
    const t = this.deleteTarget();
    if (!t) return;
    const wasActive = t.id === this.type.activeId();
    const ok = this.type.remove(t.id, replacementId ?? undefined);
    this.deleteTarget.set(null);
    if (!ok) {
      this.toast.error('No se pudo eliminar', 'Selecciona una configuración alternativa válida.');
      return;
    }
    if (this.editingId() === t.id) this.newConfig();
    this.toast.ok(
      'Configuración eliminada',
      wasActive ? `Se aplicó «${this.type.active().name}» en su lugar.` : `«${t.name}» se eliminó del registro.`,
    );
  }

  protected kb(bytes?: number): string {
    return bytes ? `${Math.round(bytes / 1024)} KB` : '';
  }
}
