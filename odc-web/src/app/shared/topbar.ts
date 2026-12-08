import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { ThemeService } from '../core/theme.service';
import { Icon } from './icon';
import { Logo } from './logo';

/**
 * Barra superior común: logo a la izquierda, navegación centrada (contenido con el atributo
 * `topnav`) y acciones + modo nocturno a la derecha.
 */
@Component({
  selector: 'app-topbar',
  imports: [Logo, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="bar">
      <app-logo [link]="home()" />
      <div class="center"><ng-content select="[topnav]" /></div>
      <div class="right">
        <ng-content />
        <button type="button" class="icon-btn night" (click)="theme.toggleNight()"
          [attr.aria-pressed]="theme.night()"
          [attr.aria-label]="theme.night() ? 'Desactivar modo nocturno' : 'Activar modo nocturno'"
          [title]="theme.night() ? 'Modo nocturno activado' : 'Modo nocturno desactivado'">
          <app-icon [name]="theme.night() ? 'moon' : 'sun'" />
        </button>
      </div>
    </header>
  `,
  styles: `
    :host { display: block; position: sticky; top: 0; z-index: 30; }
    .bar {
      min-height: var(--topbar-h);
      display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 16px;
      padding: 0 var(--gutter);
      background: color-mix(in srgb, var(--bg) 88%, transparent);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--line);
    }
    app-logo { justify-self: start; max-width: 100%; }
    .center { display: flex; justify-content: center; align-self: stretch; }
    .center:empty { display: none; }
    .right { justify-self: end; display: flex; align-items: center; gap: 10px; }
    .night { width: 36px; height: 36px; }
    .night app-icon { width: 17px; height: 17px; }

    /* Sin navegación central: logo | acciones */
    .bar:has(.center:empty) { grid-template-columns: minmax(0, 1fr) auto; }

    /* Móvil: la navegación baja a una segunda fila centrada */
    @media (max-width: 760px) {
      .bar { grid-template-columns: minmax(0, 1fr) auto; gap: 8px 10px; }
      .center { grid-column: 1 / -1; grid-row: 2; }
      .right { grid-row: 1; grid-column: 2; gap: 6px; }
      app-logo { grid-row: 1; padding: 9px 0; }
    }
  `,
})
export class Topbar {
  protected theme = inject(ThemeService);
  readonly home = input('/');
}
