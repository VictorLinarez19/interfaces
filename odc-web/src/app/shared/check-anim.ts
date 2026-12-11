import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import checkData from './animations/check.json';

type LottiePlayer = typeof import('lottie-web/build/player/lottie_light').default;
type LottieAnimation = ReturnType<LottiePlayer['loadAnimation']>;

/** Se carga una sola vez y en su propio chunk: no pesa en la carga inicial de la app. */
let player: Promise<LottiePlayer> | null = null;
export const loadLottie = () => (player ??= import('lottie-web/build/player/lottie_light').then(m => m.default));

/**
 * Animación Lottie de confirmación (círculo + check).
 * Los colores del JSON se ignoran: el CSS pinta el trazo con `--anim-color`
 * (por defecto el fondo de la paleta activa), así que sigue al tema en vivo,
 * incluso si la paleta cambia mientras se reproduce.
 */
@Component({
  selector: 'app-check-anim',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: ``,
  styles: `
    :host { display: block; width: 100%; height: 100%; --anim-color: var(--bg); }
    :host ::ng-deep svg { display: block; }
    /* Las reglas CSS tienen prioridad sobre los atributos fill/stroke que escribe lottie. */
    :host ::ng-deep .lt-ring path { stroke: var(--anim-color); }
    :host ::ng-deep .lt-check path { fill: var(--anim-color); }
  `,
})
export class CheckAnim {
  constructor() {
    const el = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
    let anim: LottieAnimation | null = null;
    let destroyed = false;

    afterNextRender(async () => {
      const lottie = await loadLottie();
      if (destroyed) return;
      // Copia por instancia (lottie modifica los datos) y clases para poder colorear cada capa por CSS.
      const data = structuredClone(checkData) as typeof checkData & { layers: { cl?: string }[] };
      data.layers[0].cl = 'lt-ring';
      data.layers[1].cl = 'lt-check';
      anim = lottie.loadAnimation({ container: el, renderer: 'svg', loop: false, autoplay: false, animationData: data });
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) anim.goToAndStop(anim.totalFrames - 1, true);
      else anim.play();
    });

    inject(DestroyRef).onDestroy(() => {
      destroyed = true;
      anim?.destroy();
    });
  }
}
