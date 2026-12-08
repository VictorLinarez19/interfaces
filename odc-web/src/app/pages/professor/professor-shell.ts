import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { Icon } from '../../shared/icon';
import { Topbar } from '../../shared/topbar';

@Component({
  selector: 'app-professor-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Topbar, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocClick($event)',
    '(document:keydown.escape)': 'open.set(false)',
  },
  template: `
    <app-topbar home="/professor">
      <div class="menu">
        <button type="button" class="btn" [class.is-open]="open()" (click)="open.set(!open())"
          aria-haspopup="menu" [attr.aria-expanded]="open()" aria-controls="cfg-menu">
          <app-icon name="settings" /><span class="hide-sm">Configuración</span><app-icon name="chevron" class="chev" />
        </button>
        @if (open()) {
          <div class="dropdown" id="cfg-menu" role="menu">
            <a role="menuitem" routerLink="/professor/colors" routerLinkActive="is-active" (click)="open.set(false)">
              <app-icon name="palette" /> Colores
            </a>
            <a role="menuitem" routerLink="/professor/typography" routerLinkActive="is-active" (click)="open.set(false)">
              <app-icon name="type" /> Tipografía
            </a>
          </div>
        }
      </div>
      <span class="user hide-sm">{{ firstName() }}</span>
      <button type="button" class="icon-btn out" (click)="auth.logout()" aria-label="Cerrar sesión" title="Cerrar sesión">
        <app-icon name="logout" />
      </button>
    </app-topbar>

    <main class="content">
      <router-outlet />
    </main>
  `,
  styles: `
    :host { display: block; min-height: 100dvh; }
    .content { min-height: calc(100dvh - var(--topbar-h)); }

    .menu { position: relative; }
    .menu .btn { gap: 8px; }
    .chev { width: 13px !important; height: 13px !important; transition: transform .2s var(--ease); }
    .btn.is-open { border-color: var(--accent); color: var(--accent); }
    .btn.is-open .chev { transform: rotate(180deg); }

    .dropdown {
      position: absolute; right: 0; top: calc(100% + 8px); z-index: 40;
      min-width: 200px; padding: 6px;
      display: grid; gap: 2px;
      background: var(--surface); border: 1px solid var(--line-strong);
      box-shadow: 0 18px 40px -12px rgb(0 0 0 / .45);
      animation: drop .18s var(--ease) both;
    }
    .dropdown a {
      display: flex; align-items: center; gap: 10px;
      padding: 10px 12px; font-size: 14px; color: var(--text);
      transition: background-color .15s, color .15s;
    }
    .dropdown a:hover, .dropdown a:focus-visible { background: var(--accent-soft); color: var(--accent); outline: none; }
    .dropdown a.is-active { color: var(--accent); }
    .dropdown app-icon { width: 16px; height: 16px; }

    .user { font-size: 14px; color: var(--muted); }
    .out { width: 36px; height: 36px; }

    @keyframes drop { from { opacity: 0; transform: translateY(-4px); } }
    @media (max-width: 560px) { .hide-sm { display: none; } }
  `,
})
export class ProfessorShell {
  protected auth = inject(AuthService);
  private host = inject(ElementRef<HTMLElement>);

  protected open = signal(false);

  protected firstName = computed(() => {
    const name = (this.auth.session()?.name ?? '').replace(/^prof\.?\s*/i, '');
    return name.split(/\s+/)[0] ?? '';
  });

  protected onDocClick(e: MouseEvent): void {
    const menu = this.host.nativeElement.querySelector('.menu');
    if (this.open() && menu && !menu.contains(e.target as Node)) this.open.set(false);
  }
}
