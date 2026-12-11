import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AvisosService, DURACION_CONFIRMACION } from '../../servicios/avisos.service';
import { SesionService } from '../../servicios/sesion.service';

/**
 * PANEL DEL PROFESOR (página principal)
 * Por ahora está vacía a propósito: la configuración (Colores y Tipografía)
 * se abre desde el botón de ajustes de la barra superior (ver marco-profesor.ts).
 * Justo después de ingresar muestra la confirmación (check).
 */
@Component({
  selector: 'app-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ``,
})
export class Panel {
  constructor() {
    if (inject(SesionService).tomarBienvenida()) {
      inject(AvisosService).exito('Sesión iniciada', 'Bienvenido al panel del profesor.', DURACION_CONFIRMACION);
    }
  }
}
