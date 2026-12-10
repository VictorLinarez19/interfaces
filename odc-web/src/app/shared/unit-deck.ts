import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, signal,
} from '@angular/core';
import { CourseUnit } from '../core/units.data';
import { Icon } from './icon';

/** Cuántas cartas se ven detrás de la del frente. */
const VISIBLE_BEHIND = 3;
/** Duración de la animación de «lanzar al fondo» (debe coincidir con el CSS). */
const THROW_MS = 560;

/**
 * Mazo interactivo de unidades del curso.
 * Las cartas se reparten una tras otra al entrar en pantalla; los botones I–VII,
 * las flechas, el teclado o un clic sobre el mazo traen la unidad elegida al frente.
 */
@Component({
  selector: 'app-unit-deck',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="deck-wrap" [class.is-dealt]="dealt()" [class.is-dealing]="dealing()">
      <!-- Mazo (decorativo para lectores de pantalla: la información está en el panel y las pestañas) -->
      <div class="deck" aria-hidden="true">
        @for (u of units(); track u.n; let i = $index) {
          <div class="card" [class.is-front]="depth(i) === 0" [class.is-hidden]="depth(i) > visibleBehind"
            [class.is-out]="thrown() === i"
            [style.--d]="depth(i)" [style.--r]="tilt(i)" [style.--deal]="dealOrder(i)"
            (click)="onCardClick(i)">
            <img [src]="u.img" alt="" width="800" height="500" [attr.loading]="i < 2 ? 'eager' : 'lazy'" />
            <div class="card-body">
              <span class="card-n">Unidad {{ u.roman }}</span>
              <span class="card-title">{{ u.title }}</span>
            </div>
            <span class="card-roman">{{ u.roman }}</span>
          </div>
        }
      </div>

      <!-- Detalle de la unidad activa -->
      <div class="detail" id="unit-panel" role="tabpanel" [attr.aria-labelledby]="'unit-tab-' + active()" aria-live="polite">
        @for (u of [current()]; track u.n) {
          <div class="detail-in">
            <span class="d-roman" aria-hidden="true">{{ u.roman }}</span>
            <span class="d-kicker">Unidad {{ u.roman }} de {{ last().roman }}</span>
            <h3 class="d-title">{{ u.title }}</h3>
            <p class="d-text">{{ u.summary }}</p>
            <button type="button" class="d-next" (click)="next()">
              {{ active() === units().length - 1 ? 'Volver a la primera' : 'Siguiente: ' + nextUnit().short }}
              <app-icon name="arrow" />
            </button>
          </div>
        }
      </div>

      <!-- Controles -->
      <div class="controls">
        <button type="button" class="btn nav" (click)="prev()" aria-label="Unidad anterior"><app-icon name="arrow-left" /></button>
        <div class="tabs" role="tablist" aria-label="Unidades del curso" (keydown)="onKey($event)">
          @for (u of units(); track u.n; let i = $index) {
            <button type="button" role="tab" class="tab" [id]="'unit-tab-' + i" aria-controls="unit-panel"
              [attr.aria-selected]="active() === i" [attr.tabindex]="active() === i ? 0 : -1"
              [title]="u.title" [style.--deal]="i" (click)="select(i)">{{ u.roman }}</button>
          }
        </div>
        <button type="button" class="btn nav" (click)="next()" aria-label="Unidad siguiente"><app-icon name="arrow" /></button>

      </div>
    </div>
  `,
  styles: `
    :host { display: block; }

    .deck-wrap {
      display: grid;
      grid-template-columns: minmax(0, 460px) minmax(0, 1fr);
      grid-template-areas: 'deck detail' 'controls controls';
      gap: clamp(24px, 4vh, 40px) clamp(28px, 5vw, 72px);
      align-items: center;
    }

    /* ------------------------------------------------ mazo */
    .deck {
      grid-area: deck;
      display: grid;
      padding-top: calc(${VISIBLE_BEHIND} * 14px);
      perspective: 1400px;
    }
    .card {
      grid-area: 1 / 1;
      position: relative;
      display: grid; grid-template-rows: auto 1fr;
      background: var(--surface);
      border: 1px solid var(--line-strong);
      box-shadow: 0 22px 40px -26px rgb(0 0 0 / .7);
      overflow: hidden;
      cursor: pointer;
      user-select: none;
      transform-origin: 50% 0;
      z-index: calc(20 - var(--d));
      transform: translateY(calc(var(--d) * -14px)) scale(calc(1 - var(--d) * .045)) rotate(calc(var(--r) * 1deg));
      transition: transform .55s var(--ease), opacity .4s ease, border-color .25s, filter .4s;
      filter: brightness(calc(1 - var(--d) * .1));
    }
    .card.is-hidden { opacity: 0; pointer-events: none; }
    .card.is-front { border-color: var(--accent); }
    .card.is-front:hover { transform: translateY(-4px); }
    .card:not(.is-front):hover { filter: brightness(1.05); }

    .card img { width: 100%; height: auto; aspect-ratio: 16 / 10; object-fit: cover; background: var(--surface-2); pointer-events: none; }
    .card-body { display: grid; gap: 4px; padding: 14px 18px 18px; }
    .card-n { font-size: 13px; color: var(--accent); font-weight: 600; }
    .card-title { font-family: var(--font-display); font-size: 19px; font-weight: 600; line-height: 1.2; letter-spacing: -.01em; }
    .card-roman {
      position: absolute; top: 10px; right: 10px;
      min-width: 34px; height: 26px; padding: 0 6px; display: grid; place-items: center;
      background: var(--accent); color: var(--on-accent);
      font-family: var(--font-display); font-weight: 700; font-size: 13px;
    }

    /* La carta que deja el frente sale hacia un lado y vuelve al fondo del mazo. */
    .card.is-out { animation: throw ${THROW_MS}ms var(--ease) both; }
    @keyframes throw {
      0%   { z-index: 30; opacity: 1; transform: none; }
      45%  { z-index: 30; opacity: 1; transform: translate(52%, -4%) rotate(9deg); }
      46%  { z-index: 0; }
      100% { z-index: 0; opacity: 0; transform: translateY(calc(${VISIBLE_BEHIND} * -14px)) scale(.86); }
    }

    /* Reparto inicial: cartas fuera de su sitio hasta que la sección se ve. */
    .deck-wrap:not(.is-dealt) .card { opacity: 0; transform: translate(10%, 140px) rotate(9deg); }
    .deck-wrap:not(.is-dealt) .tab { opacity: 0; transform: translateY(10px); }
    .deck-wrap:not(.is-dealt) .detail { opacity: 0; transform: translateX(16px); }
    .is-dealing .card { transition-delay: calc(var(--deal) * 140ms); }
    .is-dealing .tab { transition-delay: calc(400ms + var(--deal) * 60ms); }
    .is-dealing .detail { transition-delay: 640ms; }

    /* ------------------------------------------------ detalle */
    .detail { grid-area: detail; position: relative; min-width: 0; transition: opacity .5s ease, transform .5s var(--ease); }
    .detail-in { position: relative; display: grid; gap: 10px; justify-items: start; animation: detail-in .45s var(--ease) both; }
    @keyframes detail-in { from { opacity: 0; transform: translateY(12px); } }
    .d-roman {
      position: absolute; right: 0; top: -.3em; z-index: -1;
      font-family: var(--font-display); font-weight: 700; font-size: clamp(90px, 14vw, 190px); line-height: 1;
      color: transparent; -webkit-text-stroke: 1px var(--line-strong); letter-spacing: -.04em;
    }
    .d-kicker { font-family: var(--font-mono); font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: var(--accent); }
    .d-title { font-family: var(--font-display); font-weight: 700; font-size: clamp(24px, 3vw, 38px); line-height: 1.1; letter-spacing: -.02em; max-width: 18ch; }
    .d-text { color: var(--muted); font-size: var(--t-body); line-height: 1.6; max-width: 46ch; }
    .d-next {
      margin-top: 6px; display: inline-flex; align-items: center; gap: 8px;
      font-size: 14px; font-weight: 600; color: var(--text);
      border-bottom: 1px solid var(--accent); padding-bottom: 2px;
      transition: color .2s, gap .2s var(--ease);
    }
    .d-next:hover { color: var(--accent); gap: 12px; }
    .d-next app-icon { width: 15px; height: 15px; }

    /* ------------------------------------------------ controles */
    .controls { grid-area: controls; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .nav { width: 42px; height: 42px; padding: 0; flex: none; }
    .nav app-icon { width: 16px; height: 16px; }
    .tabs { display: flex; gap: 6px; }
    .tab {
      width: 46px; height: 42px;
      font-family: var(--font-display); font-weight: 600; font-size: 14px;
      color: var(--muted); border: 1px solid var(--line-strong); background: var(--bg);
      transition: color .2s, background-color .25s, border-color .2s, opacity .4s ease, transform .4s var(--ease);
    }
    .tab:hover { color: var(--accent); border-color: var(--accent); }
    .tab[aria-selected='true'] { background: var(--accent); border-color: var(--accent); color: var(--on-accent); transform: translateY(-3px); }
    .tab:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }


    /* ------------------------------------------------ responsive */
    @media (max-width: 860px) {
      .deck-wrap {
        grid-template-columns: minmax(0, 1fr);
        grid-template-areas: 'deck' 'controls' 'detail';
        justify-items: stretch;
      }
      .deck { width: min(100%, 440px); justify-self: center; }
      .controls { justify-content: center; }
    }
    @media (max-width: 480px) {
      .controls { gap: 6px; }
      .tabs { gap: 4px; flex: 1; justify-content: space-between; }
      .tab { width: auto; flex: 1; min-width: 0; height: 38px; font-size: 13px; }
      .nav { width: 34px; height: 38px; }
      .card-title { font-size: 17px; }
    }
  `,
})
export class UnitDeck {
  readonly units = input.required<CourseUnit[]>();

  protected readonly visibleBehind = VISIBLE_BEHIND;
  protected active = signal(0);
  /** Índice de la carta que se está lanzando al fondo. */
  protected thrown = signal<number | null>(null);
  protected dealt = signal(false);
  protected dealing = signal(false);

  protected current = computed(() => this.units()[this.active()]);
  protected last = computed(() => this.units()[this.units().length - 1]);
  protected nextUnit = computed(() => this.units()[(this.active() + 1) % this.units().length]);

  private host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private throwTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const io = new IntersectionObserver(entries => {
        if (!entries.some(e => e.isIntersecting)) return;
        io.disconnect();
        this.dealing.set(true);
        this.dealt.set(true);
        // Fin del reparto: se quitan los retrasos para que la interacción responda al instante.
        setTimeout(() => this.dealing.set(false), 1400);
      }, { threshold: 0.25 });
      io.observe(this.host);
      destroyRef.onDestroy(() => io.disconnect());
    });
    destroyRef.onDestroy(() => clearTimeout(this.throwTimer));
  }

  /** Posición de la unidad `i` en el mazo: 0 = frente. */
  protected depth(i: number): number {
    const n = this.units().length;
    return (i - this.active() + n) % n;
  }

  /** Ligera rotación alterna de las cartas de atrás, para que parezca un mazo real. */
  protected tilt(i: number): number {
    const d = this.depth(i);
    return d === 0 ? 0 : (i % 2 ? 1 : -1) * (1 + d * 0.5);
  }

  /** Orden del reparto: primero las de atrás, la del frente llega la última. */
  protected dealOrder(i: number): number {
    return Math.max(0, VISIBLE_BEHIND - this.depth(i));
  }

  protected select(i: number): void {
    const n = this.units().length;
    const target = ((i % n) + n) % n;
    if (target === this.active()) return;
    // Solo al avanzar una posición la carta del frente «se lanza» al fondo.
    const prev = this.active();
    clearTimeout(this.throwTimer);
    if (target === (prev + 1) % n) {
      this.thrown.set(prev);
      this.throwTimer = setTimeout(() => this.thrown.set(null), THROW_MS);
    } else {
      this.thrown.set(null);
    }
    this.active.set(target);
  }

  protected next(): void { this.select(this.active() + 1); }
  protected prev(): void { this.select(this.active() - 1); }

  protected onCardClick(i: number): void {
    if (this.depth(i) === 0) this.next();
    else this.select(i);
  }

  protected onKey(e: KeyboardEvent): void {
    const n = this.units().length;
    const map: Record<string, number> = { ArrowRight: this.active() + 1, ArrowLeft: this.active() - 1, Home: 0, End: n - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    this.select(map[e.key]);
    // Patrón de pestañas: el foco sigue a la pestaña activa.
    (this.host.querySelector(`#unit-tab-${this.active()}`) as HTMLElement | null)?.focus();
  }
}
