import { ChangeDetectionStrategy, Component, afterNextRender, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';
import { CheckAnim, loadLottie } from './check-anim';
import { Icon } from './icon';

@Component({
  selector: 'app-toasts',
  imports: [Icon, CheckAnim],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stack" role="status" aria-live="polite">
      @for (t of toasts.toasts(); track t.id) {
        <div class="toast" [class]="'toast toast--' + t.tone">
          @if (t.tone === 'ok') {
            <!-- Confirmación: animación con el color de fondo de la paleta activa -->
            <span class="ico ico--anim"><app-check-anim /></span>
          } @else {
            <span class="ico"><app-icon [name]="t.tone === 'error' ? 'alert' : 'eye'" [stroke]="2" /></span>
          }
          <div class="body">
            <strong>{{ t.title }}</strong>
            @if (t.detail) { <span>{{ t.detail }}</span> }
          </div>
          <button type="button" class="close" (click)="toasts.dismiss(t.id)" aria-label="Cerrar aviso">
            <app-icon name="x" />
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    /* Centrado en la pantalla para que el aviso no pase desapercibido. */
    .stack {
      position: fixed; z-index: 100; left: 50%; top: 50%; translate: -50% -50%;
      display: grid; gap: 8px; width: min(400px, calc(100vw - 32px)); pointer-events: none;
    }
    .toast {
      pointer-events: auto;
      display: grid; grid-template-columns: auto 1fr auto; gap: 12px; align-items: start;
      padding: 12px 12px 12px 14px;
      background: var(--surface-2); border: 1px solid var(--line-strong); border-left: 3px solid var(--accent);
      box-shadow: 0 18px 40px -20px rgb(0 0 0 / .6);
      animation: toast-in .35s var(--ease) both;
    }
    .toast--error { border-left-style: double; border-left-width: 5px; }
    .ico {
      display: grid; place-items: center; width: 22px; height: 22px;
      background: var(--accent); color: var(--on-accent);
    }
    .ico app-icon { width: 13px; height: 13px; }
    /* El lienzo de la animación (1000×1000) deja mucho margen alrededor del círculo:
       se amplía y se recorta para que el círculo ocupe casi todo el recuadro. */
    .ico--anim { position: relative; width: 38px; height: 38px; overflow: hidden; }
    .ico--anim app-check-anim { position: absolute; left: 50%; top: 50%; width: 60px; height: 60px; translate: -50% -50%; }
    .body { display: grid; gap: 2px; font-size: 13px; line-height: 1.4; }
    .body strong { font-family: var(--font-display); font-weight: 600; font-size: 14px; }
    .body span { color: var(--muted); }
    .close { color: var(--muted); width: 22px; height: 22px; display: grid; place-items: center; }
    .close:hover { color: var(--text); }
    .close app-icon { width: 13px; height: 13px; }
    @keyframes toast-in { from { opacity: 0; transform: scale(.94); } }
  `,
})
export class ToastOutlet {
  protected toasts = inject(ToastService);

  constructor() {
    // Precarga el reproductor para que el primer aviso de confirmación se anime sin retraso.
    afterNextRender(() => setTimeout(loadLottie, 1500));
  }
}
