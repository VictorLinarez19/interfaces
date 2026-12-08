import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';

/** Última posición del indicador: permite que se deslice también al cambiar de página
 *  (p. ej. Inicio → Ingresar → Registro) aunque el menú se vuelva a crear. */
let last: { x: number; w: number } | null = null;

/**
 * Sombreado inferior que marca la sección actual del menú central y se desliza
 * hacia el elemento `.is-current` cada vez que cambia.
 */
@Directive({ selector: 'nav[topnav]' })
export class NavIndicator {
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const ind = document.createElement('span');
      ind.className = 'topnav-ind';
      ind.setAttribute('aria-hidden', 'true');
      host.appendChild(ind);

      const set = (x: number, w: number, animate: boolean) => {
        ind.style.transition = animate ? '' : 'none';
        ind.style.transform = `translateX(${x}px)`;
        ind.style.width = `${w}px`;
      };

      const place = (animate: boolean) => {
        const cur = host.querySelector<HTMLElement>('.is-current');
        if (!cur) {
          ind.style.opacity = '0';
          return;
        }
        set(cur.offsetLeft, cur.offsetWidth, animate);
        ind.style.opacity = '1';
        last = { x: cur.offsetLeft, w: cur.offsetWidth };
      };

      if (last) {
        // Parte de donde quedó en la página anterior; la clase .is-current puede llegar
        // un instante después (routerLinkActive) y el observador hará el deslizamiento.
        set(last.x, last.w, false);
        ind.style.opacity = '1';
        void ind.offsetWidth; // fija la posición de partida antes de animar
        if (host.querySelector('.is-current')) place(true);
        else setTimeout(() => place(true), 120); // si no hay sección actual, se oculta
      } else {
        place(false);
      }

      const mo = new MutationObserver(() => place(true));
      mo.observe(host, { subtree: true, attributes: true, attributeFilter: ['class'] });
      // Solo reubica sin animar si el menú cambia de tamaño de verdad (el observador
      // también se dispara al empezar a observar, y eso cortaría el deslizamiento).
      let width = host.offsetWidth;
      const ro = new ResizeObserver(() => {
        if (host.offsetWidth === width) return;
        width = host.offsetWidth;
        place(false);
      });
      ro.observe(host);
      destroyRef.onDestroy(() => {
        mo.disconnect();
        ro.disconnect();
      });
    });
  }
}
