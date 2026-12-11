import { ChangeDetectionStrategy, Component, afterNextRender, inject } from '@angular/core';
import { AvisosService } from '../servicios/avisos.service';
import { AnimacionCheck, cargarLottie } from './animacion-check';
import { Icono } from './icono';

/**
 * AVISOS EN PANTALLA
 * Muestra los mensajes que las páginas envían con AvisosService
 * (por ejemplo "Paleta guardada"). Está una sola vez, en app.ts.
 */
@Component({
  selector: 'app-avisos',
  imports: [Icono, AnimacionCheck],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pila" role="status" aria-live="polite">
      @for (a of avisos.lista(); track a.id) {
        <div [class]="'aviso aviso--' + a.tipo">
          @if (a.tipo === 'exito') {
            <!-- Éxito: animación de check con los colores de la paleta -->
            <span class="icono icono--animado"><app-animacion-check /></span>
          } @else {
            <span class="icono"><app-icono [nombre]="a.tipo === 'error' ? 'alerta' : 'ojo'" [grosor]="2" /></span>
          }
          <div class="cuerpo">
            <strong>{{ a.titulo }}</strong>
            @if (a.detalle) { <span>{{ a.detalle }}</span> }
          </div>
          <button type="button" class="cerrar" (click)="avisos.cerrar(a.id)" aria-label="Cerrar aviso">
            <app-icono nombre="cerrar" />
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    /* Centrado en la pantalla para que no pase desapercibido. */
    .pila {
      position: fixed; z-index: 100; left: 50%; top: 50%; translate: -50% -50%;
      display: grid; gap: 8px; width: min(400px, calc(100vw - 32px)); pointer-events: none;
    }
    .aviso {
      pointer-events: auto;
      display: grid; grid-template-columns: auto 1fr auto; gap: 12px; align-items: start;
      padding: 12px 12px 12px 14px;
      background: var(--surface-2); border: 1px solid var(--line-strong); border-left: 3px solid var(--accent);
      box-shadow: 0 18px 40px -20px rgb(0 0 0 / .6);
      animation: entrar .35s var(--ease) both;
    }
    .aviso--error { border-left-style: double; border-left-width: 5px; }
    .icono {
      display: grid; place-items: center; width: 22px; height: 22px;
      background: var(--accent); color: var(--on-accent);
    }
    .icono app-icono { width: 13px; height: 13px; }
    /* La animación trae mucho margen alrededor: se agranda y se recorta para que el círculo llene el cuadro. */
    .icono--animado { position: relative; width: 38px; height: 38px; overflow: hidden; }
    .icono--animado app-animacion-check { position: absolute; left: 50%; top: 50%; width: 60px; height: 60px; translate: -50% -50%; }
    .cuerpo { display: grid; gap: 2px; font-size: 13px; line-height: 1.4; }
    .cuerpo strong { font-family: var(--font-display); font-weight: 600; font-size: 14px; }
    .cuerpo span { color: var(--muted); }
    .cerrar { color: var(--muted); width: 22px; height: 22px; display: grid; place-items: center; }
    .cerrar:hover { color: var(--text); }
    .cerrar app-icono { width: 13px; height: 13px; }
    @keyframes entrar { from { opacity: 0; transform: scale(.94); } }
  `,
})
export class Avisos {
  protected avisos = inject(AvisosService);

  constructor() {
    // Descarga Lottie con anticipación para que el primer aviso de éxito se anime sin demora.
    afterNextRender(() => setTimeout(cargarLottie, 1500));
  }
}
