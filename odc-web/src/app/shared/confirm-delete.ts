import { ChangeDetectionStrategy, Component, effect, input, output, signal } from '@angular/core';
import { Icon } from './icon';
import { Modal } from './modal';

export interface Alternative {
  id: string;
  name: string;
  /** Muestras de color o texto auxiliar para reconocer la alternativa. */
  swatches?: string[];
  note?: string;
}

/**
 * Confirmación de eliminación. Si el elemento está aplicado, obliga a elegir
 * una alternativa válida que se aplicará antes de borrarlo.
 */
@Component({
  selector: 'app-confirm-delete',
  imports: [Modal, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [open]="open()" [heading]="'Eliminar ' + kind()" kicker="Acción irreversible" (closed)="cancel.emit()">
      <p class="lead-q">
        ¿Eliminar <strong>«{{ name() }}»</strong>? Esta acción no se puede deshacer.
      </p>

      @if (isActive()) {
        <div class="warn" role="alert">
          <span class="warn-ico"><app-icon name="alert" [stroke]="2" /></span>
          <div>
            <strong>Esta {{ kind() }} está aplicada ahora mismo (ACTIVE / CURRENT THEME).</strong>
            <p>Elige qué configuración aplicar en su lugar. Se aplicará primero y después se eliminará la actual.</p>
          </div>
        </div>

        <fieldset class="alts">
          <legend class="label">Aplicar en su lugar</legend>
          @for (a of alternatives(); track a.id) {
            <label class="alt" [class.is-checked]="choice() === a.id">
              <input type="radio" name="alt" [value]="a.id" [checked]="choice() === a.id" (change)="choice.set(a.id)" />
              <span class="radio" aria-hidden="true"></span>
              <span class="alt-name">{{ a.name }}</span>
              @if (a.swatches) {
                <span class="sw">
                  @for (c of a.swatches; track $index) { <i [style.background]="c"></i> }
                </span>
              }
              @if (a.note) { <span class="note">{{ a.note }}</span> }
            </label>
          }
        </fieldset>
      }

      <ng-container actions>
        <button type="button" class="btn" (click)="cancel.emit()">Cancelar</button>
        <button type="button" class="btn btn--primary" [disabled]="isActive() && !choice()" (click)="confirm.emit(choice())">
          <app-icon name="trash" />
          {{ isActive() ? 'Aplicar selección y eliminar' : 'Eliminar definitivamente' }}
        </button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .lead-q { font-size: 15px; line-height: 1.5; }
    .warn {
      display: grid; grid-template-columns: auto 1fr; gap: 12px; margin-top: 16px; padding: 12px 14px;
      border: 1px dashed var(--accent); background: var(--accent-soft); font-size: 13.5px; line-height: 1.45;
    }
    .warn p { color: var(--muted); margin-top: 4px; }
    .warn-ico { display: grid; place-items: center; width: 26px; height: 26px; background: var(--accent); color: var(--on-accent); }
    .warn-ico app-icon { width: 15px; height: 15px; }
    .alts { border: 0; padding: 0; margin: 16px 0 0; display: grid; gap: 6px; }
    .alts legend { margin-bottom: 8px; }
    .alt {
      position: relative; display: flex; align-items: center; gap: 12px; padding: 10px 12px;
      border: 1px solid var(--line); cursor: pointer; transition: border-color .2s, background-color .2s;
    }
    .alt:hover { border-color: var(--line-strong); }
    .alt.is-checked { border-color: var(--accent); background: var(--accent-soft); }
    .alt input { position: absolute; opacity: 0; }
    .alt input:focus-visible + .radio { outline: 2px solid var(--accent); outline-offset: 2px; }
    .radio { width: 14px; height: 14px; border: 1px solid var(--muted); border-radius: 50%; flex: none; display: grid; place-items: center; }
    .is-checked .radio { border-color: var(--accent); }
    .is-checked .radio::after { content: ''; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); }
    .alt-name { font-weight: 600; font-size: 14px; flex: 1; min-width: 0; }
    .sw { display: flex; }
    .sw i { width: 16px; height: 16px; border: 1px solid var(--line-strong); margin-left: -1px; }
    .note { font-family: var(--font-mono); font-size: 10.5px; color: var(--muted); letter-spacing: .06em; }
  `,
})
export class ConfirmDelete {
  readonly open = input(false);
  readonly kind = input('paleta');
  readonly name = input('');
  readonly isActive = input(false);
  readonly alternatives = input<Alternative[]>([]);
  readonly confirm = output<string | null>();
  readonly cancel = output<void>();

  protected choice = signal<string | null>(null);

  constructor() {
    effect(() => {
      if (this.open()) this.choice.set(null);
    });
  }
}
