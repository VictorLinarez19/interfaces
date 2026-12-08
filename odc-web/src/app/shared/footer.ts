import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { COURSE } from '../core/units.data';

/** Pie de página común. */
@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="foot">
      <div class="brand">
        <svg class="chip" viewBox="0 0 32 32" aria-hidden="true">
          <rect x="7" y="7" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" />
          <rect x="12" y="12" width="8" height="8" fill="currentColor" />
          <path d="M11 2v5M16 2v5M21 2v5M11 25v5M16 25v5M21 25v5M2 11h5M2 16h5M2 21h5M25 11h5M25 16h5M25 21h5"
            stroke="currentColor" stroke-width="2" />
        </svg>
        <span class="txt">
          <b>{{ course.name }}</b>
          <small>{{ course.university }}</small>
        </span>
      </div>

      <nav class="links" aria-label="Pie de página">
        <a routerLink="/">Inicio</a>
        <a routerLink="/" fragment="contenido">Contenido</a>
        @if (home()) {
          <a [routerLink]="home()">Mi panel</a>
        } @else {
          <a routerLink="/login">Ingresar</a>
          <a routerLink="/register">Registro</a>
        }
      </nav>

      <small class="copy">{{ course.faculty }} · {{ year }}</small>
    </footer>
  `,
  styles: `
    :host { display: block; }
    .foot {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
      align-items: center;
      gap: 18px 24px;
      padding: 26px var(--gutter);
      background: color-mix(in srgb, var(--surface) 82%, transparent);
      border-top: 1px solid var(--line);
      box-shadow: 0 -14px 34px -22px rgb(0 0 0 / .55), inset 0 1px 0 color-mix(in srgb, var(--text) 6%, transparent);
    }
    .brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .chip { width: 28px; height: 28px; flex: none; color: var(--accent); }
    .txt { display: grid; line-height: 1.3; min-width: 0; }
    .txt b { font-family: var(--font-display); font-weight: 600; font-size: 15px; }
    .txt small { color: var(--muted); font-size: 12.5px; }
    .links { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 22px; }
    .links a { font-size: 13.5px; color: var(--muted); transition: color .2s; }
    .links a:hover { color: var(--accent); }
    .copy { justify-self: end; color: var(--muted); font-size: 12.5px; text-align: right; }

    @media (max-width: 760px) {
      .foot { grid-template-columns: 1fr; justify-items: center; text-align: center; }
      .brand { justify-content: center; }
      .copy { justify-self: center; text-align: center; }
    }
  `,
})
export class Footer {
  private auth = inject(AuthService);
  protected course = COURSE;
  protected year = new Date().getFullYear();
  protected home = computed(() => {
    const s = this.auth.session();
    return s ? this.auth.homeFor(s.role) : null;
  });
}
