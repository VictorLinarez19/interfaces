import { Injectable, signal } from '@angular/core';

export type ToastTone = 'ok' | 'error' | 'info';

export interface Toast {
  id: number;
  tone: ToastTone;
  title: string;
  detail?: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private seq = 0;
  readonly toasts = signal<Toast[]>([]);

  show(tone: ToastTone, title: string, detail?: string, ms = 3200): void {
    const id = ++this.seq;
    this.toasts.update(list => [...list.slice(-2), { id, tone, title, detail }]);
    setTimeout(() => this.dismiss(id), ms);
  }

  ok(title: string, detail?: string) { this.show('ok', title, detail); }
  error(title: string, detail?: string) { this.show('error', title, detail, 4200); }
  info(title: string, detail?: string) { this.show('info', title, detail); }

  dismiss(id: number): void {
    this.toasts.update(list => list.filter(t => t.id !== id));
  }
}
