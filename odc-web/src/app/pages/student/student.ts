import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { Footer } from '../../shared/footer';
import { Icon } from '../../shared/icon';
import { Topbar } from '../../shared/topbar';

/** Vista del estudiante: por ahora sin contenido, solo bienvenida. */
@Component({
  selector: 'app-student',
  imports: [Topbar, Icon, Footer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-topbar home="/student">
      <span class="user">{{ firstName() }}</span>
      <button type="button" class="icon-btn out" (click)="auth.logout()" aria-label="Cerrar sesión" title="Cerrar sesión">
        <app-icon name="logout" />
      </button>
    </app-topbar>

    <main class="wrap page-enter">
      <h1 class="title">Hola, <span class="hl">{{ firstName() }}</span>.</h1>
      <p class="lead">Pronto encontrarás aquí el contenido de la materia.</p>
    </main>
    <app-footer />
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 100dvh; }
    .wrap {
      flex: 1;
      display: grid; align-content: center; gap: 12px;
      padding: clamp(32px, 8vh, 96px) var(--gutter);
    }
    .title {
      font-family: var(--font-display); font-weight: 700; letter-spacing: -.035em; line-height: 1;
      font-size: clamp(40px, 7vw, calc(var(--fs-title) * 1.4));
    }
    .hl { color: var(--accent); }
    .user { font-size: 14px; color: var(--muted); }
    .out { width: 36px; height: 36px; }
  `,
})
export class Student {
  protected auth = inject(AuthService);
  protected firstName = computed(() => (this.auth.session()?.name ?? 'estudiante').split(/\s+/)[0]);
}
