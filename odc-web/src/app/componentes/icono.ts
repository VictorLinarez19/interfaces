import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

/** Dibujos de los íconos (trazos SVG en una cuadrícula de 24×24). */
const ICONOS: Record<string, string> = {
  'flecha': '<path d="M4 12h15M13 6l6 6-6 6"/>',
  'flecha-izq': '<path d="M20 12H5M11 6l-6 6 6 6"/>',
  'check': '<path d="M4 12.5l5 5L20 6.5"/>',
  'cerrar': '<path d="M6 6l12 12M18 6L6 18"/>',
  'alerta': '<path d="M12 3l10 18H2L12 3z"/><path d="M12 10v5M12 18v.01"/>',
  'editar': '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  'copiar': '<rect x="8" y="8" width="12" height="12"/><path d="M16 8V4H4v12h4"/>',
  'borrar': '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  'aplicar': '<path d="M7 5l12 7-12 7V5z"/>',
  'ojo': '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  'ojo-tachado': '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.6 9.6 0 0 0 4.4-1"/>',
  'paleta': '<rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="8"/><rect x="3" y="13" width="8" height="8"/><path d="M13 17h8M17 13v8"/>',
  'letra': '<path d="M4 7V4h16v3M12 4v16M8 20h8"/>',
  'salir': '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>',
  'subir': '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  'archivo': '<path d="M6 3h8l4 4v14H6V3z"/><path d="M14 3v4h4"/>',
  'mas': '<path d="M12 5v14M5 12h14"/>',
  'menos': '<path d="M5 12h14"/>',
  'deshacer': '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  'candado': '<rect x="5" y="11" width="14" height="10"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  'chip': '<rect x="6" y="6" width="12" height="12"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  'usuario': '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  'capas': '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
  'sol': '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  'luna': '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  'ajustes': '<path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.7l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.7v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2z" stroke-linejoin="round"/><circle cx="12" cy="12" r="3"/>',
  'abajo': '<path d="M6 9l6 6 6-6"/>',
};

/**
 * ÍCONO
 * Uso: <app-icono nombre="flecha" />  — el nombre debe existir en la lista ICONOS.
 * Toma el color del texto que lo rodea (currentColor).
 */
@Component({
  selector: 'app-icono',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  styles: `
    :host { display: inline-grid; place-items: center; width: 16px; height: 16px; flex: none; line-height: 0; }
    svg { width: 100%; height: 100%; display: block; }
  `,
  template: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" [attr.stroke-width]="grosor()"
    stroke-linecap="square" stroke-linejoin="miter" [innerHTML]="dibujo()"></svg>`,
})
export class Icono {
  private sanitizador = inject(DomSanitizer);
  /** Nombre del ícono. */
  readonly nombre = input.required<string>();
  /** Grosor del trazo. */
  readonly grosor = input(1.75);
  /** Los trazos son fijos y confiables, por eso se marcan como HTML seguro. */
  protected dibujo = computed(() => this.sanitizador.bypassSecurityTrustHtml(ICONOS[this.nombre()] ?? ''));
}
