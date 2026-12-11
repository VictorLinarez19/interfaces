import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MATERIA } from '../datos/materia';
import { SesionService } from '../servicios/sesion.service';

/** PIE DE PÁGINA: nombre de la materia, enlaces y facultad. */
@Component({
  selector: 'app-pie-pagina',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="pie">
      <div class="marca">
        <svg class="chip" viewBox="0 0 32 32" aria-hidden="true">
          <rect x="7" y="7" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" />
          <rect x="12" y="12" width="8" height="8" fill="currentColor" />
          <path d="M11 2v5M16 2v5M21 2v5M11 25v5M16 25v5M21 25v5M2 11h5M2 16h5M2 21h5M25 11h5M25 16h5M25 21h5"
            stroke="currentColor" stroke-width="2" />
        </svg>
        <span class="textos">
          <b>{{ materia.nombre }}</b>
          <small>{{ materia.universidad }}</small>
        </span>
      </div>

      <nav class="enlaces" aria-label="Pie de página">
        <a routerLink="/">Inicio</a>
        <a routerLink="/" fragment="contenido">Contenido</a>
        <!-- Con sesión: enlace a su panel. Sin sesión: ingresar y registro. -->
        @if (miPanel()) {
          <a [routerLink]="miPanel()">Mi panel</a>
        } @else {
          <a routerLink="/ingresar">Ingresar</a>
          <a routerLink="/registro">Registro</a>
        }
      </nav>

      <small class="derechos">{{ materia.facultad }} · {{ anio }}</small>
    </footer>
  `,
  styles: `
    :host { display: block; }
    .pie {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
      align-items: center;
      gap: 18px 24px;
      padding: 26px var(--gutter);
      background: color-mix(in srgb, var(--surface) 82%, transparent);
      border-top: 1px solid var(--line);
      box-shadow: 0 -14px 34px -22px rgb(0 0 0 / .55), inset 0 1px 0 color-mix(in srgb, var(--text) 6%, transparent);
    }
    .marca { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .chip { width: 28px; height: 28px; flex: none; color: var(--accent); }
    .textos { display: grid; line-height: 1.3; min-width: 0; }
    .textos b { font-family: var(--font-display); font-weight: 600; font-size: 15px; }
    .textos small { color: var(--muted); font-size: 12.5px; }
    .enlaces { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 22px; }
    .enlaces a { font-size: 13.5px; color: var(--muted); transition: color .2s; }
    .enlaces a:hover { color: var(--accent); }
    .derechos { justify-self: end; color: var(--muted); font-size: 12.5px; text-align: right; }

    /* Celular: todo apilado y centrado */
    @media (max-width: 760px) {
      .pie { grid-template-columns: 1fr; justify-items: center; text-align: center; }
      .marca { justify-content: center; }
      .derechos { justify-self: center; text-align: center; }
    }
  `,
})
export class PiePagina {
  private sesiones = inject(SesionService);
  protected materia = MATERIA;
  protected anio = new Date().getFullYear();
  /** Dirección del panel del usuario, o null si no hay sesión. */
  protected miPanel = computed(() => {
    const sesion = this.sesiones.sesion();
    return sesion ? this.sesiones.inicioSegunRol(sesion.rol) : null;
  });
}
