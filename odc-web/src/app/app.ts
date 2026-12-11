import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Avisos } from './componentes/avisos';
import { FiltrosDaltonismo } from './componentes/filtros-daltonismo';
import { TemaService } from './servicios/tema.service';
import { TipografiaService } from './servicios/tipografia.service';

/**
 * COMPONENTE RAÍZ
 * Es la "caja" que contiene toda la aplicación:
 * · <router-outlet> es el hueco donde se muestra la página de la ruta actual;
 * · <app-avisos> muestra los mensajes emergentes;
 * · <app-filtros-daltonismo> define los filtros que usa la vista previa de colores.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Avisos, FiltrosDaltonismo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-filtros-daltonismo />
    <router-outlet />
    <app-avisos />
  `,
})
export class App {
  // Se crean al arrancar para pintar la página con la paleta y la tipografía guardadas.
  private tema = inject(TemaService);
  private tipografia = inject(TipografiaService);
}
