import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { BarraSuperior } from '../../componentes/barra-superior';
import { Icono } from '../../componentes/icono';
import { SesionService } from '../../servicios/sesion.service';

/**
 * MARCO DEL PROFESOR
 * Todas las páginas del profesor van dentro de este marco.
 * · Arriba: barra con el botón "Configuración" (abre un menú con Colores y Tipografía),
 *   el nombre del profesor y el botón de salir.
 * · Abajo: <router-outlet>, donde se muestra la página hija (panel, colores o tipografía).
 */
@Component({
  selector: 'app-marco-profesor',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, BarraSuperior, Icono],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    // Un clic fuera del menú o la tecla Esc lo cierran.
    '(document:click)': 'alHacerClic($event)',
    '(document:keydown.escape)': 'menuAbierto.set(false)',
  },
  template: `
    <app-barra-superior inicio="/profesor">
      <div class="menu">
        <button type="button" class="btn" [class.abierto]="menuAbierto()" (click)="menuAbierto.set(!menuAbierto())"
          aria-haspopup="menu" [attr.aria-expanded]="menuAbierto()" aria-controls="menu-configuracion">
          <app-icono nombre="ajustes" /><span class="ocultar-celular">Configuración</span><app-icono nombre="abajo" class="flechita" />
        </button>
        @if (menuAbierto()) {
          <div class="desplegable" id="menu-configuracion" role="menu">
            <a role="menuitem" routerLink="/profesor/colores" routerLinkActive="activo" (click)="menuAbierto.set(false)">
              <app-icono nombre="paleta" /> Colores
            </a>
            <a role="menuitem" routerLink="/profesor/tipografia" routerLinkActive="activo" (click)="menuAbierto.set(false)">
              <app-icono nombre="letra" /> Tipografía
            </a>
          </div>
        }
      </div>
      <span class="usuario ocultar-celular">{{ primerNombre() }}</span>
      <button type="button" class="icon-btn salir" (click)="sesiones.cerrarSesion()" aria-label="Cerrar sesión" title="Cerrar sesión">
        <app-icono nombre="salir" />
      </button>
    </app-barra-superior>

    <main class="contenido">
      <router-outlet />
    </main>
  `,
  styles: `
    :host { display: block; min-height: 100dvh; }
    .contenido { min-height: calc(100dvh - var(--topbar-h)); }

    .menu { position: relative; }
    .menu .btn { gap: 8px; }
    .flechita { width: 13px !important; height: 13px !important; transition: transform .2s var(--ease); }
    .btn.abierto { border-color: var(--accent); color: var(--accent); }
    .btn.abierto .flechita { transform: rotate(180deg); }

    .desplegable {
      position: absolute; right: 0; top: calc(100% + 8px); z-index: 40;
      min-width: 200px; padding: 6px;
      display: grid; gap: 2px;
      background: var(--surface); border: 1px solid var(--line-strong);
      box-shadow: 0 18px 40px -12px rgb(0 0 0 / .45);
      animation: bajar .18s var(--ease) both;
    }
    .desplegable a {
      display: flex; align-items: center; gap: 10px;
      padding: 10px 12px; font-size: 14px; color: var(--text);
      transition: background-color .15s, color .15s;
    }
    .desplegable a:hover, .desplegable a:focus-visible { background: var(--accent-soft); color: var(--accent); outline: none; }
    .desplegable a.activo { color: var(--accent); }
    .desplegable app-icono { width: 16px; height: 16px; }

    .usuario { font-size: 14px; color: var(--muted); }
    .salir { width: 36px; height: 36px; }

    @keyframes bajar { from { opacity: 0; transform: translateY(-4px); } }
    @media (max-width: 560px) { .ocultar-celular { display: none; } }
  `,
})
export class MarcoProfesor {
  protected sesiones = inject(SesionService);
  private elemento = inject(ElementRef<HTMLElement>);

  protected menuAbierto = signal(false);

  /** "Prof. Ana Pérez" → "Ana" */
  protected primerNombre = computed(() => {
    const nombre = (this.sesiones.sesion()?.nombre ?? '').replace(/^prof\.?\s*/i, '');
    return nombre.split(/\s+/)[0] ?? '';
  });

  /** Cierra el menú si se hace clic en cualquier parte fuera de él. */
  protected alHacerClic(e: MouseEvent): void {
    const menu = this.elemento.nativeElement.querySelector('.menu');
    if (this.menuAbierto() && menu && !menu.contains(e.target as Node)) this.menuAbierto.set(false);
  }
}
