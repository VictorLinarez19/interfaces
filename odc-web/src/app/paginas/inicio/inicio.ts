import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BarraSuperior } from '../../componentes/barra-superior';
import { CarruselUnidades } from '../../componentes/carrusel-unidades';
import { IndicadorMenu } from '../../componentes/indicador-menu';
import { PiePagina } from '../../componentes/pie-pagina';
import { Procesador3d } from '../../componentes/procesador-3d';
import { MATERIA, UNIDADES } from '../../datos/materia';
import { SesionService } from '../../servicios/sesion.service';

/**
 * PÁGINA DE INICIO (la que ve cualquier visitante)
 * Tiene el banner con el procesador 3D y el carrusel con las 7 unidades.
 * El menú de arriba marca en qué sección estás mientras bajas.
 */
@Component({
  selector: 'app-inicio',
  imports: [RouterLink, BarraSuperior, Procesador3d, PiePagina, IndicadorMenu, CarruselUnidades],
  // Escucha el desplazamiento de la ventana para saber qué sección se está viendo.
  host: { '(window:scroll)': 'alDesplazar()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class Inicio {
  protected sesiones = inject(SesionService);
  protected unidades = UNIDADES;
  protected materia = MATERIA;
  /** Sección visible, para resaltarla en el menú. */
  protected seccion = signal<'inicio' | 'contenido'>('inicio');

  /** Con sesión lleva a su panel; sin sesión, a la página de ingreso. */
  protected enlaceAcceso(): string {
    const sesion = this.sesiones.sesion();
    return sesion ? this.sesiones.inicioSegunRol(sesion.rol) : '/ingresar';
  }

  protected irAContenido(): void {
    const contenido = document.getElementById('contenido');
    if (!contenido) return;
    const barra = document.querySelector('app-barra-superior') as HTMLElement | null;
    this.seccion.set('contenido');
    // Baja hasta la sección, dejando espacio para la barra superior.
    this.desplazarA(contenido.getBoundingClientRect().top + window.scrollY - (barra?.offsetHeight ?? 0));
  }

  protected irArriba(): void {
    this.seccion.set('inicio');
    this.desplazarA(0);
  }

  /** Desplazamiento suave. Si el navegador no lo anima, salta directamente. */
  private desplazarA(y: number): void {
    const inicio = window.scrollY;
    if (Math.abs(y - inicio) < 2) return;
    window.scrollTo({ top: y, behavior: 'smooth' });
    setTimeout(() => {
      if (Math.abs(window.scrollY - inicio) < 2) window.scrollTo({ top: y, behavior: 'instant' });
    }, 350);
  }

  /** Al bajar, cuando "Contenido" ocupa la pantalla, se marca en el menú. */
  protected alDesplazar(): void {
    const contenido = document.getElementById('contenido');
    if (!contenido) return;
    const llego = contenido.getBoundingClientRect().top < window.innerHeight * 0.45;
    this.seccion.set(llego ? 'contenido' : 'inicio');
  }
}
