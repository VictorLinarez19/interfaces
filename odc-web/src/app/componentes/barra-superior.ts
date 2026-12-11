import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { TemaService } from '../servicios/tema.service';
import { Icono } from './icono';
import { Logo } from './logo';

/**
 * BARRA SUPERIOR (se repite en todas las páginas)
 * · Izquierda: el logo.
 * · Centro: el menú que mande la página, con la clase "menu-central".
 * · Derecha: lo demás que mande la página (usuario, salir...) y el botón de modo nocturno.
 *
 * Uso:
 *   <app-barra-superior>
 *     <nav class="menu-central">...</nav>   ← va al centro
 *     <button>Salir</button>                ← va a la derecha
 *   </app-barra-superior>
 */
@Component({
  selector: 'app-barra-superior',
  imports: [Logo, Icono],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="barra">
      <app-logo [enlace]="inicio()" />
      <div class="centro"><ng-content select=".menu-central" /></div>
      <div class="derecha">
        <ng-content />
        <button type="button" class="icon-btn nocturno" (click)="tema.alternarNocturno()"
          [attr.aria-pressed]="tema.nocturno()"
          [attr.aria-label]="tema.nocturno() ? 'Desactivar modo nocturno' : 'Activar modo nocturno'"
          [title]="tema.nocturno() ? 'Modo nocturno activado' : 'Modo nocturno desactivado'">
          <app-icono [nombre]="tema.nocturno() ? 'luna' : 'sol'" />
        </button>
      </div>
    </header>
  `,
  styles: `
    :host { display: block; position: sticky; top: 0; z-index: 30; }
    .barra {
      min-height: var(--topbar-h);
      display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 16px;
      padding: 0 var(--gutter);
      background: color-mix(in srgb, var(--bg) 88%, transparent);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--line);
    }
    app-logo { justify-self: start; max-width: 100%; }
    .centro { display: flex; justify-content: center; align-self: stretch; }
    .centro:empty { display: none; }
    .derecha { justify-self: end; display: flex; align-items: center; gap: 10px; }
    .nocturno { width: 36px; height: 36px; }
    .nocturno app-icono { width: 17px; height: 17px; }

    /* Sin menú central: solo logo | acciones */
    .barra:has(.centro:empty) { grid-template-columns: minmax(0, 1fr) auto; }

    /* Celular: el menú baja a una segunda fila centrada */
    @media (max-width: 760px) {
      .barra { grid-template-columns: minmax(0, 1fr) auto; gap: 8px 10px; }
      .centro { grid-column: 1 / -1; grid-row: 2; }
      .derecha { grid-row: 1; grid-column: 2; gap: 6px; }
      app-logo { grid-row: 1; padding: 9px 0; }
    }
  `,
})
export class BarraSuperior {
  protected tema = inject(TemaService);
  /** A dónde lleva el logo. */
  readonly inicio = input('/');
}
