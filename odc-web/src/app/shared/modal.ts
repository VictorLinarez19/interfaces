import {
  ChangeDetectionStrategy, Component, ElementRef, effect, input, output, viewChild,
} from '@angular/core';
import { Icon } from './icon';

/** Diálogo modal accesible sobre <dialog> nativo (foco atrapado y Esc para cerrar). */
@Component({
  selector: 'app-modal',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dlg class="modal" [class.modal--wide]="wide()" [attr.aria-labelledby]="'mt-' + uid"
      (cancel)="$event.preventDefault(); closed.emit()" (click)="onBackdrop($event)">
      <div class="frame corners">
        <header class="head">
          <div>
            @if (kicker()) { <p class="label label--accent">{{ kicker() }}</p> }
            <h2 class="title" [id]="'mt-' + uid">{{ heading() }}</h2>
          </div>
          <button type="button" class="icon-btn" (click)="closed.emit()" aria-label="Cerrar">
            <app-icon name="x" />
          </button>
        </header>
        <div class="content scroll-y"><ng-content /></div>
        <footer class="foot"><ng-content select="[actions]" /></footer>
      </div>
    </dialog>
  `,
  styles: `
    .modal {
      width: min(520px, calc(100vw - 24px));
      max-height: calc(100dvh - 24px);
      padding: 0; border: 0; background: transparent; color: var(--text); overflow: visible;
    }
    .modal--wide { width: min(1080px, calc(100vw - 24px)); }
    .modal::backdrop { background: color-mix(in srgb, var(--bg) 78%, transparent); backdrop-filter: blur(6px); }
    .modal[open] { animation: pop .3s var(--ease) both; }
    .frame {
      display: flex; flex-direction: column; max-height: calc(100dvh - 24px);
      background: var(--surface); border: 1px solid var(--line-strong);
      box-shadow: 0 30px 80px -30px rgb(0 0 0 / .7);
    }
    .head {
      display: flex; justify-content: space-between; align-items: flex-start; gap: 16px;
      padding: 18px 20px 14px; border-bottom: 1px solid var(--line);
    }
    .title { font-family: var(--font-display); font-size: 22px; font-weight: 600; letter-spacing: -.02em; margin-top: 4px; line-height: 1.15; }
    .content { padding: 18px 20px; min-height: 0; }
    .foot {
      display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px;
      padding: 14px 20px; border-top: 1px solid var(--line);
    }
    .foot:empty { display: none; }
    @keyframes pop { from { opacity: 0; transform: translateY(12px) scale(.985); } }
  `,
})
export class Modal {
  private static seq = 0;
  protected uid = ++Modal.seq;

  readonly open = input(false);
  readonly heading = input.required<string>();
  readonly kicker = input('');
  readonly wide = input(false);
  readonly closed = output<void>();

  private dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  constructor() {
    effect(() => {
      const d = this.dlg().nativeElement;
      if (this.open() && !d.open) d.showModal();
      if (!this.open() && d.open) d.close();
    });
  }

  protected onBackdrop(e: MouseEvent): void {
    if (e.target === this.dlg().nativeElement) this.closed.emit();
  }
}
