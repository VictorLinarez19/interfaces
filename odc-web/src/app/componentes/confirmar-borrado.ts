import { ChangeDetectionStrategy, Component, effect, input, output, signal } from '@angular/core';
import { Icono } from './icono';
import { Modal } from './modal';

/** Opción que se puede aplicar en lugar de lo que se va a borrar. */
export interface Alternativa {
  id: string;
  nombre: string;
  /** Muestras de color (paletas) o una nota (tipografías) para reconocerla. */
  muestras?: string[];
  nota?: string;
}

/**
 * CONFIRMAR BORRADO
 * Pregunta antes de eliminar una paleta o tipografía. Si lo que se borra
 * está aplicado ahora, obliga a elegir otra opción que se aplicará en su lugar.
 */
@Component({
  selector: 'app-confirmar-borrado',
  imports: [Modal, Icono],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [abierto]="abierto()" [titulo]="'Eliminar ' + tipo()" antetitulo="Acción irreversible" (cerrado)="cancelar.emit()">
      <p class="pregunta">
        ¿Eliminar <strong>«{{ nombre() }}»</strong>? Esta acción no se puede deshacer.
      </p>

      @if (estaActiva()) {
        <div class="aviso" role="alert">
          <span class="aviso-icono"><app-icono nombre="alerta" [grosor]="2" /></span>
          <div>
            <strong>Esta {{ tipo() }} está aplicada ahora mismo.</strong>
            <p>Elige cuál aplicar en su lugar. Se aplicará primero y después se eliminará la actual.</p>
          </div>
        </div>

        <fieldset class="alternativas">
          <legend class="label">Aplicar en su lugar</legend>
          @for (a of alternativas(); track a.id) {
            <label class="alt" [class.is-checked]="eleccion() === a.id">
              <input type="radio" name="alternativa" [value]="a.id" [checked]="eleccion() === a.id" (change)="eleccion.set(a.id)" />
              <span class="radio" aria-hidden="true"></span>
              <span class="alt-nombre">{{ a.nombre }}</span>
              @if (a.muestras) {
                <span class="muestras">
                  @for (c of a.muestras; track $index) { <i [style.background]="c"></i> }
                </span>
              }
              @if (a.nota) { <span class="nota">{{ a.nota }}</span> }
            </label>
          }
        </fieldset>
      }

      <ng-container acciones>
        <button type="button" class="btn" (click)="cancelar.emit()">Cancelar</button>
        <button type="button" class="btn btn--primary" [disabled]="estaActiva() && !eleccion()" (click)="confirmar.emit(eleccion())">
          <app-icono nombre="borrar" />
          {{ estaActiva() ? 'Aplicar selección y eliminar' : 'Eliminar definitivamente' }}
        </button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .pregunta { font-size: 15px; line-height: 1.5; }
    .aviso {
      display: grid; grid-template-columns: auto 1fr; gap: 12px; margin-top: 16px; padding: 12px 14px;
      border: 1px dashed var(--accent); background: var(--accent-soft); font-size: 13.5px; line-height: 1.45;
    }
    .aviso p { color: var(--muted); margin-top: 4px; }
    .aviso-icono { display: grid; place-items: center; width: 26px; height: 26px; background: var(--accent); color: var(--on-accent); }
    .aviso-icono app-icono { width: 15px; height: 15px; }
    .alternativas { border: 0; padding: 0; margin: 16px 0 0; display: grid; gap: 6px; }
    .alternativas legend { margin-bottom: 8px; }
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
    .alt-nombre { font-weight: 600; font-size: 14px; flex: 1; min-width: 0; }
    .muestras { display: flex; }
    .muestras i { width: 16px; height: 16px; border: 1px solid var(--line-strong); margin-left: -1px; }
    .nota { font-family: var(--font-mono); font-size: 10.5px; color: var(--muted); letter-spacing: .06em; }
  `,
})
export class ConfirmarBorrado {
  readonly abierto = input(false);
  /** Qué se borra: "paleta", "configuración tipográfica"... */
  readonly tipo = input('paleta');
  readonly nombre = input('');
  readonly estaActiva = input(false);
  readonly alternativas = input<Alternativa[]>([]);
  /** Se emite con el id de la alternativa elegida (o null si no hacía falta elegir). */
  readonly confirmar = output<string | null>();
  readonly cancelar = output<void>();

  protected eleccion = signal<string | null>(null);

  constructor() {
    // Cada vez que se abre, empieza sin ninguna alternativa marcada.
    effect(() => {
      if (this.abierto()) this.eleccion.set(null);
    });
  }
}
