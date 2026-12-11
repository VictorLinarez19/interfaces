import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import datosCheck from './animaciones/check.json';

type ReproductorLottie = typeof import('lottie-web/build/player/lottie_light').default;
type AnimacionLottie = ReturnType<ReproductorLottie['loadAnimation']>;

/** La librería Lottie se descarga una sola vez y aparte, para no hacer más lenta la carga inicial. */
let reproductor: Promise<ReproductorLottie> | null = null;
export const cargarLottie = () =>
  (reproductor ??= import('lottie-web/build/player/lottie_light').then(m => m.default));

/**
 * ANIMACIÓN DE CONFIRMACIÓN (círculo + check)
 * Reproduce una animación Lottie (archivo animaciones/check.json).
 * Los colores del archivo se ignoran: el CSS la pinta con el color de fondo
 * de la paleta activa, así que siempre combina con el tema.
 */
@Component({
  selector: 'app-animacion-check',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: ``,
  styles: `
    :host { display: block; width: 100%; height: 100%; --color-animacion: var(--bg); }
    :host ::ng-deep svg { display: block; }
    /* Estas reglas CSS ganan a los colores que escribe Lottie. */
    :host ::ng-deep .lt-anillo path { stroke: var(--color-animacion); }
    :host ::ng-deep .lt-check path { fill: var(--color-animacion); }
  `,
})
export class AnimacionCheck {
  constructor() {
    const contenedor = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
    let animacion: AnimacionLottie | null = null;
    let destruido = false;

    afterNextRender(async () => {
      const lottie = await cargarLottie();
      if (destruido) return;
      // Copia propia de los datos (Lottie los modifica) y una clase en cada capa para colorearla por CSS.
      const datos = structuredClone(datosCheck) as typeof datosCheck & { layers: { cl?: string }[] };
      datos.layers[0].cl = 'lt-anillo';
      datos.layers[1].cl = 'lt-check';
      animacion = lottie.loadAnimation({ container: contenedor, renderer: 'svg', loop: false, autoplay: false, animationData: datos });
      // Si la persona pidió menos movimiento en su sistema, se muestra directamente el final.
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) animacion.goToAndStop(animacion.totalFrames - 1, true);
      else animacion.play();
    });

    inject(DestroyRef).onDestroy(() => {
      destruido = true;
      animacion?.destroy();
    });
  }
}
