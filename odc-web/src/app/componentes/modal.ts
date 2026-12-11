import { ChangeDetectionStrategy, Component, ElementRef, effect, input, output, viewChild } from '@angular/core';
import { Icono } from './icono';

/**
 * VENTANA MODAL (diálogo)
 * Usa la etiqueta <dialog> del navegador, que ya bloquea el resto de la página
 * y se cierra con la tecla Esc.
 *
 * Uso:
 *   <app-modal [abierto]="mostrar()" titulo="Título" (cerrado)="mostrar.set(false)">
 *     Contenido...
 *     <ng-container acciones> botones de abajo </ng-container>
 *   </app-modal>
 */
@Component({
  selector: 'app-modal',
  imports: [Icono],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialogo class="modal" [class.modal--ancho]="ancho()" [attr.aria-labelledby]="'modal-titulo-' + numero"
      (cancel)="$event.preventDefault(); cerrado.emit()" (click)="alClicFuera($event)">
      <div class="marco corners">
        <header class="cabecera">
          <div>
            @if (antetitulo()) { <p class="label label--accent">{{ antetitulo() }}</p> }
            <h2 class="titulo" [id]="'modal-titulo-' + numero">{{ titulo() }}</h2>
          </div>
          <button type="button" class="icon-btn" (click)="cerrado.emit()" aria-label="Cerrar">
            <app-icono nombre="cerrar" />
          </button>
        </header>
        <div class="contenido scroll-y"><ng-content /></div>
        <footer class="pie"><ng-content select="[acciones]" /></footer>
      </div>
    </dialog>
  `,
  styles: `
    .modal {
      width: min(520px, calc(100vw - 24px));
      max-height: calc(100dvh - 24px);
      padding: 0; border: 0; background: transparent; color: var(--text); overflow: visible;
    }
    .modal--ancho { width: min(1080px, calc(100vw - 24px)); }
    .modal::backdrop { background: color-mix(in srgb, var(--bg) 78%, transparent); backdrop-filter: blur(6px); }
    .modal[open] { animation: aparecer .3s var(--ease) both; }
    .marco {
      display: flex; flex-direction: column; max-height: calc(100dvh - 24px);
      background: var(--surface); border: 1px solid var(--line-strong);
      box-shadow: 0 30px 80px -30px rgb(0 0 0 / .7);
    }
    .cabecera {
      display: flex; justify-content: space-between; align-items: flex-start; gap: 16px;
      padding: 18px 20px 14px; border-bottom: 1px solid var(--line);
    }
    .titulo { font-family: var(--font-display); font-size: 22px; font-weight: 600; letter-spacing: -.02em; margin-top: 4px; line-height: 1.15; }
    .contenido { padding: 18px 20px; min-height: 0; }
    .pie {
      display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px;
      padding: 14px 20px; border-top: 1px solid var(--line);
    }
    .pie:empty { display: none; }
    @keyframes aparecer { from { opacity: 0; transform: translateY(12px) scale(.985); } }
  `,
})
export class Modal {
  /** Contador para dar a cada modal un id distinto. */
  private static contador = 0;
  protected numero = ++Modal.contador;

  readonly abierto = input(false);
  readonly titulo = input.required<string>();
  /** Texto pequeño encima del título (opcional). */
  readonly antetitulo = input('');
  readonly ancho = input(false);
  /** Avisa al padre que el usuario quiere cerrar (✕, Esc o clic fuera). */
  readonly cerrado = output<void>();

  private dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    // Abre o cierra el <dialog> cuando cambia la entrada "abierto".
    effect(() => {
      const d = this.dialogo().nativeElement;
      if (this.abierto() && !d.open) d.showModal();
      if (!this.abierto() && d.open) d.close();
    });
  }

  /** Un clic en el fondo oscuro (fuera del cuadro) cierra el modal. */
  protected alClicFuera(e: MouseEvent): void {
    if (e.target === this.dialogo().nativeElement) this.cerrado.emit();
  }
}
