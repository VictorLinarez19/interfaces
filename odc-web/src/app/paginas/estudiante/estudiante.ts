import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { BarraSuperior } from '../../componentes/barra-superior';
import { Icono } from '../../componentes/icono';
import { PiePagina } from '../../componentes/pie-pagina';
import { AvisosService, DURACION_CONFIRMACION } from '../../servicios/avisos.service';
import { SesionService } from '../../servicios/sesion.service';

/**
 * PÁGINA DEL ESTUDIANTE: por ahora solo da la bienvenida.
 * Justo después de ingresar, primero sale la confirmación (check) y luego el saludo.
 */
@Component({
  selector: 'app-estudiante',
  imports: [BarraSuperior, Icono, PiePagina],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-barra-superior inicio="/estudiante">
      <span class="usuario">{{ primerNombre() }}</span>
      <button type="button" class="icon-btn salir" (click)="sesiones.cerrarSesion()" aria-label="Cerrar sesión" title="Cerrar sesión">
        <app-icono nombre="salir" />
      </button>
    </app-barra-superior>

    <main class="zona">
      @if (mostrarSaludo()) {
        <div class="saludo page-enter">
          <h1 class="titulo">Hola, <span class="resaltado">{{ primerNombre() }}</span>.</h1>
          <p class="lead">Pronto encontrarás aquí el contenido de la materia.</p>
        </div>
      }
    </main>

    <app-pie-pagina />
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 100dvh; }
    .zona {
      flex: 1;
      display: grid; align-content: center; gap: 12px;
      padding: clamp(32px, 8vh, 96px) var(--gutter);
    }
    .saludo { display: grid; gap: 12px; }
    .titulo {
      font-family: var(--font-display); font-weight: 700; letter-spacing: -.035em; line-height: 1;
      font-size: clamp(40px, 7vw, calc(var(--fs-title) * 1.4));
    }
    .resaltado { color: var(--accent); }
    .usuario { font-size: 14px; color: var(--muted); }
    .salir { width: 36px; height: 36px; }
  `,
})
export class Estudiante {
  protected sesiones = inject(SesionService);
  private avisos = inject(AvisosService);
  /** El saludo se esconde mientras se ve la confirmación de ingreso. */
  protected mostrarSaludo = signal(true);

  constructor() {
    if (this.sesiones.tomarBienvenida()) {
      this.mostrarSaludo.set(false);
      this.avisos
        .exito('Sesión iniciada', 'Bienvenido a tu espacio de estudiante.', DURACION_CONFIRMACION)
        .then(() => this.mostrarSaludo.set(true));
    }
  }

  /** "Ana María Pérez" → "Ana" */
  protected primerNombre = computed(() => (this.sesiones.sesion()?.nombre ?? 'estudiante').split(/\s+/)[0]);
}
