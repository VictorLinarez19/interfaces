import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';
import { Icon } from './icon';

@Component({
  selector: 'app-toasts',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stack" role="status" aria-live="polite">
      @for (t of toasts.toasts(); track t.id) {
        <div class="toast" [class]="'toast toast--' + t.tone">
          <span class="ico"><app-icon [name]="t.tone === 'error' ? 'alert' : t.tone === 'ok' ? 'check' : 'eye'" [stroke]="2" /></span>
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
    .stack {
      position: fixed; z-index: 100; right: 16px; bottom: 16px;
      display: grid; gap: 8px; width: min(380px, calc(100vw - 32px)); pointer-events: none;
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
    .body { display: grid; gap: 2px; font-size: 13px; line-height: 1.4; }
    .body strong { font-family: var(--font-display); font-weight: 600; font-size: 14px; }
    .body span { color: var(--muted); }
    .close { color: var(--muted); width: 22px; height: 22px; display: grid; place-items: center; }
    .close:hover { color: var(--text); }
    .close app-icon { width: 13px; height: 13px; }
    @keyframes toast-in { from { opacity: 0; transform: translateY(10px); } }
  `,
})
export class ToastOutlet {
  protected toasts = inject(ToastService);
}
