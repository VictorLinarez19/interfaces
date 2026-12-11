import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { BarraSuperior } from '../../componentes/barra-superior';
import { IndicadorMenu } from '../../componentes/indicador-menu';
import { PiePagina } from '../../componentes/pie-pagina';

/**
 * MARCO DE ACCESO
 * Lo comparten Ingresar y Registro: barra superior, una tarjeta centrada
 * (donde cada página pone su formulario con <ng-content>) y el pie de página.
 */
@Component({
  selector: 'app-marco-acceso',
  imports: [BarraSuperior, RouterLink, RouterLinkActive, PiePagina, IndicadorMenu],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-barra-superior>
      <nav class="menu-central" aria-label="Principal">
        <a routerLink="/">Inicio</a>
        <a routerLink="/" fragment="contenido">Contenido</a>
        <!-- routerLinkActive pone la clase "actual" en el enlace de la página abierta -->
        <a routerLink="/ingresar" routerLinkActive="actual" ariaCurrentWhenActive="page">Ingresar</a>
        <a routerLink="/registro" routerLinkActive="actual" ariaCurrentWhenActive="page">Registro</a>
      </nav>
    </app-barra-superior>

    <main class="zona page-enter">
      <div class="tarjeta">
        <ng-content />
      </div>
      <p class="nota">Demostración académica: los datos se guardan solo en este navegador. No uses contraseñas reales.</p>
    </main>

    <app-pie-pagina />
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 100dvh; }
    .zona {
      flex: 1;
      display: grid; align-content: center; justify-items: center; gap: 16px;
      padding: clamp(24px, 6vh, 64px) var(--gutter);
    }
    .tarjeta {
      width: min(460px, 100%);
      padding: clamp(22px, 4vw, 36px);
      background: var(--surface);
      border: 1px solid var(--line);
    }
    .nota { max-width: 460px; text-align: center; font-size: 12.5px; color: var(--muted); }
  `,
})
export class MarcoAcceso {}
