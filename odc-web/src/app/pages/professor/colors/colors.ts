import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnDestroy, computed, effect, inject, signal, untracked } from '@angular/core';
import { VISION_MODES, VisionMode, normalizeHex } from '../../../core/color';
import { COLOR_ROLES, ColorRole, Palette, PaletteColors } from '../../../core/models';
import { ThemeService } from '../../../core/theme.service';
import { ToastService } from '../../../core/toast.service';
import { Alternative, ConfirmDelete } from '../../../shared/confirm-delete';
import { Icon } from '../../../shared/icon';
import { LandingPreview } from '../../../shared/landing-preview';
import { Modal } from '../../../shared/modal';

type Pane = 'form' | 'preview';

@Component({
  selector: 'app-colors',
  imports: [LandingPreview, Icon, Modal, ConfirmDelete, DatePipe],
  host: { '(document:keydown.escape)': 'drawer.set(false)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './colors.html',
  styleUrls: ['../config-layout.css', './colors.css'],
})
export class Colors implements OnDestroy {
  protected theme = inject(ThemeService);
  private toast = inject(ToastService);

  protected roles = COLOR_ROLES;
  protected modes = VISION_MODES;

  // ------------------------------------------------------------- estado del formulario
  protected editingId = signal<string | null>(null);
  protected name = signal('');
  protected draft = signal<PaletteColors>({ ...this.theme.active().colors });
  protected hexText = signal<Record<ColorRole, string>>({ ...this.theme.active().colors });
  protected nameError = signal<string | null>(null);
  protected applyOnSave = signal(false);
  protected submitted = signal(false);

  protected pane = signal<Pane>('form');
  /** Panel lateral de paletas guardadas. */
  protected drawer = signal(false);
  protected previewVision = signal<VisionMode>('normal');
  protected evidenceOpen = signal(false);
  protected deleteTarget = signal<Palette | null>(null);

  // ------------------------------------------------------------- derivados
  protected editing = computed(() => this.theme.palettes().find(p => p.id === this.editingId()) ?? null);

  protected hexErrors = computed(() => {
    const out: Partial<Record<ColorRole, string>> = {};
    for (const r of COLOR_ROLES) {
      if (!normalizeHex(this.hexText()[r.key])) out[r.key] = 'Usa el formato #RRGGBB (ej. #0B0D10).';
    }
    return out;
  });
  protected hasHexErrors = computed(() => Object.keys(this.hexErrors()).length > 0);

  protected trialOn = computed(() => this.theme.trial() !== null);

  protected dirty = computed(() => {
    const base = this.editing()?.colors ?? this.theme.active().colors;
    const d = this.draft();
    return COLOR_ROLES.some(r => d[r.key] !== base[r.key]) || (!!this.editing() && this.name().trim() !== this.editing()!.name);
  });

  protected deleteAlternatives = computed<Alternative[]>(() => {
    const t = this.deleteTarget();
    if (!t) return [];
    return this.theme.palettes()
      .filter(p => p.id !== t.id)
      .map(p => ({ id: p.id, name: p.name, swatches: [p.colors.bg, p.colors.surface, p.colors.text, p.colors.accent, p.colors.muted] }));
  });

  constructor() {
    // Mientras la prueba global está activa, sigue al borrador en tiempo real
    effect(() => {
      const d = this.draft();
      if (untracked(() => this.theme.trial()) !== null) this.theme.trial.set({ ...d });
    });
  }

  ngOnDestroy(): void {
    this.theme.trial.set(null);
  }

  // ------------------------------------------------------------- edición de colores
  protected pickColor(role: ColorRole, value: string): void {
    const hex = normalizeHex(value);
    if (!hex) return;
    this.draft.update(d => ({ ...d, [role]: hex }));
    this.hexText.update(t => ({ ...t, [role]: hex }));
  }

  protected typeHex(role: ColorRole, value: string): void {
    const raw = value.trim();
    const withHash = raw && !raw.startsWith('#') ? '#' + raw : raw;
    this.hexText.update(t => ({ ...t, [role]: withHash }));
    const hex = normalizeHex(withHash);
    if (hex && withHash.length === 7) this.draft.update(d => ({ ...d, [role]: hex }));
  }

  protected blurHex(role: ColorRole): void {
    const hex = normalizeHex(this.hexText()[role]);
    if (hex) {
      this.hexText.update(t => ({ ...t, [role]: hex }));
      this.draft.update(d => ({ ...d, [role]: hex }));
    }
  }

  // ------------------------------------------------------------- previsualización global
  protected toggleTrial(): void {
    if (this.trialOn()) {
      this.theme.trial.set(null);
      this.toast.info('Previsualización desactivada', `Se restauró «${this.theme.active().name}».`);
    } else {
      if (this.hasHexErrors()) {
        this.toast.error('Hay colores con formato inválido', 'Corrígelos antes de previsualizar.');
        return;
      }
      this.theme.trial.set({ ...this.draft() });
      this.toast.info('Previsualizando en toda la interfaz', 'Aún no se ha guardado. Pulsa de nuevo para restaurar.');
    }
  }

  // ------------------------------------------------------------- guardar / editar
  private loadForm(name: string, colors: PaletteColors): void {
    this.name.set(name);
    this.draft.set({ ...colors });
    this.hexText.set({ ...colors });
    this.nameError.set(null);
    this.submitted.set(false);
  }

  protected newPalette(): void {
    this.editingId.set(null);
    this.loadForm('', this.theme.active().colors);
  }

  protected edit(p: Palette): void {
    if (p.locked) return;
    this.theme.trial.set(null);
    this.editingId.set(p.id);
    this.loadForm(p.name, p.colors);
    this.pane.set('form');
    this.drawer.set(false);
  }

  protected resetColors(): void {
    const base = this.editing()?.colors ?? this.theme.active().colors;
    this.draft.set({ ...base });
    this.hexText.set({ ...base });
  }

  protected onName(v: string): void {
    this.name.set(v);
    if (this.submitted()) this.validateName();
  }

  private validateName(): boolean {
    const n = this.name().trim();
    let err: string | null = null;
    if (!n) err = 'Escribe un nombre para la paleta.';
    else if (n.length < 3) err = 'El nombre debe tener al menos 3 caracteres.';
    else if (n.length > 40) err = 'Máximo 40 caracteres.';
    else if (this.theme.nameTaken(n, this.editingId())) err = 'Ya existe una paleta con ese nombre.';
    this.nameError.set(err);
    return !err;
  }

  protected save(): void {
    this.submitted.set(true);
    const nameOk = this.validateName();
    if (!nameOk || this.hasHexErrors()) {
      this.pane.set('form');
      this.toast.error('Revisa el formulario', nameOk ? 'Hay colores con formato inválido.' : this.nameError()!);
      return;
    }
    const editing = this.editing();
    const wasTrial = this.trialOn();
    let id: string;
    if (editing) {
      this.theme.update(editing.id, this.name(), this.draft());
      id = editing.id;
      this.toast.ok('Paleta actualizada', `«${this.name().trim()}» se guardó correctamente.`);
    } else {
      id = this.theme.create(this.name(), this.draft()).id;
      this.toast.ok('Paleta guardada', `«${this.name().trim()}» se añadió al registro.`);
    }
    if (wasTrial) this.theme.trial.set(null);
    if (this.applyOnSave()) this.theme.apply(id);
    this.editingId.set(id);
    this.submitted.set(false);
  }

  // ------------------------------------------------------------- registro
  /** Aplica una paleta guardada: pasa a ser la activa y el formulario vuelve a partir de ella. */
  protected apply(p: Palette): void {
    this.theme.apply(p.id);
    this.editingId.set(null);
    this.loadForm('', p.colors);
    this.toast.ok('Paleta aplicada', `«${p.name}» es ahora el tema de toda la interfaz.`);
  }

  protected duplicate(p: Palette): void {
    const copy = this.theme.duplicate(p.id);
    if (copy) {
      this.toast.ok('Paleta duplicada', `Se creó «${copy.name}». Edítala para personalizarla.`);
      this.edit(copy);
    }
  }

  protected askDelete(p: Palette): void {
    if (p.locked) return;
    this.deleteTarget.set(p);
  }

  protected confirmDelete(replacementId: string | null): void {
    const t = this.deleteTarget();
    if (!t) return;
    const wasActive = t.id === this.theme.activeId();
    const ok = this.theme.remove(t.id, replacementId ?? undefined);
    this.deleteTarget.set(null);
    if (!ok) {
      this.toast.error('No se pudo eliminar', 'Selecciona una paleta alternativa válida.');
      return;
    }
    if (this.editingId() === t.id) this.newPalette();
    const repl = wasActive ? this.theme.active().name : null;
    this.toast.ok('Paleta eliminada', repl ? `Se aplicó «${repl}» en su lugar.` : `«${t.name}» se eliminó del registro.`);
  }

  protected swatchList(c: PaletteColors): string[] {
    return [c.bg, c.surface, c.text, c.accent, c.muted];
  }
}
