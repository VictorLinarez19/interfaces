import { DestroyRef, Directive, ElementRef, afterNextRender, inject } from '@angular/core';

/**
 * Última posición del indicador. Se guarda fuera de la clase para que, al pasar
 * de una página a otra (Ingresar → Registro), el sombreado salga desde donde estaba.
 */
let ultimaPosicion: { x: number; ancho: number } | null = null;

/**
 * INDICADOR DEL MENÚ CENTRAL
 * Es una "directiva": no tiene pantalla propia, le agrega comportamiento a un elemento.
 * Se activa sola en cualquier <nav class="menu-central"> que la importe.
 *
 * Qué hace: crea el sombreado de abajo y lo desliza hasta la opción que tenga
 * la clase "actual" cada vez que esa clase cambia de opción.
 */
@Directive({ selector: 'nav.menu-central' })
export class IndicadorMenu {
  constructor() {
    const menu = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const alDestruir = inject(DestroyRef);

    // afterNextRender: espera a que el menú ya esté dibujado en pantalla.
    afterNextRender(() => {
      const indicador = document.createElement('span');
      indicador.className = 'menu-central-indicador';
      indicador.setAttribute('aria-hidden', 'true');
      menu.appendChild(indicador);

      /** Mueve el indicador a la posición x con el ancho dado (con o sin animación). */
      const mover = (x: number, ancho: number, animar: boolean) => {
        indicador.style.transition = animar ? '' : 'none';
        indicador.style.transform = `translateX(${x}px)`;
        indicador.style.width = `${ancho}px`;
      };

      /** Busca la opción actual y lleva el indicador hasta ella. */
      const ubicar = (animar: boolean) => {
        const actual = menu.querySelector<HTMLElement>('.actual');
        if (!actual) {
          indicador.style.opacity = '0';
          return;
        }
        mover(actual.offsetLeft, actual.offsetWidth, animar);
        indicador.style.opacity = '1';
        ultimaPosicion = { x: actual.offsetLeft, ancho: actual.offsetWidth };
      };

      if (ultimaPosicion) {
        // Viene de otra página: arranca donde estaba y se desliza a la opción nueva.
        mover(ultimaPosicion.x, ultimaPosicion.ancho, false);
        indicador.style.opacity = '1';
        void indicador.offsetWidth; // obliga al navegador a fijar la posición de partida
        if (menu.querySelector('.actual')) ubicar(true);
        else setTimeout(() => ubicar(true), 120); // si no hay opción actual, se oculta
      } else {
        ubicar(false);
      }

      // Vigila cuando la clase "actual" cambia de una opción a otra.
      const vigiaClases = new MutationObserver(() => ubicar(true));
      vigiaClases.observe(menu, { subtree: true, attributes: true, attributeFilter: ['class'] });

      // Si el menú cambia de ancho (ventana más chica), se reubica sin animación.
      let ancho = menu.offsetWidth;
      const vigiaTamano = new ResizeObserver(() => {
        if (menu.offsetWidth === ancho) return;
        ancho = menu.offsetWidth;
        ubicar(false);
      });
      vigiaTamano.observe(menu);

      alDestruir.onDestroy(() => {
        vigiaClases.disconnect();
        vigiaTamano.disconnect();
      });
    });
  }
}
