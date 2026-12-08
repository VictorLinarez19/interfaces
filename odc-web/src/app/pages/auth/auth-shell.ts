import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Footer } from '../../shared/footer';
import { NavIndicator } from '../../shared/nav-indicator';
import { Topbar } from '../../shared/topbar';

/** Composición compartida de login y registro: barra superior + tarjeta centrada. */
@Component({
  selector: 'app-auth-shell',
  imports: [Topbar, RouterLink, RouterLinkActive, Footer, NavIndicator],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-topbar>
      <nav topnav class="topnav" aria-label="Principal">
        <a routerLink="/">Inicio</a>
        <a routerLink="/" fragment="contenido">Contenido</a>
        <a routerLink="/login" routerLinkActive="is-current" ariaCurrentWhenActive="page">Ingresar</a>
        <a routerLink="/register" routerLinkActive="is-current" ariaCurrentWhenActive="page">Registro</a>
      </nav>
    </app-topbar>
    <main class="wrap page-enter">
      <div class="card">
        <ng-content />
      </div>
      <p class="note">Demostración académica: los datos se guardan solo en este navegador. No uses contraseñas reales.</p>
    </main>
    <app-footer />
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 100dvh; }
    .wrap {
      flex: 1;
      display: grid; align-content: center; justify-items: center; gap: 16px;
      padding: clamp(24px, 6vh, 64px) var(--gutter);
    }
    .card {
      width: min(460px, 100%);
      padding: clamp(22px, 4vw, 36px);
      background: var(--surface);
      border: 1px solid var(--line);
    }
    .note { max-width: 460px; text-align: center; font-size: 12.5px; color: var(--muted); }
  `,
})
export class AuthShell {}
