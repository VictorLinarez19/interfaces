import {
  ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterNextRender, computed, inject, input, signal,
} from '@angular/core';
import { VisionMode } from '../core/color';
import { PaletteColors, TypeSizes } from '../core/models';
import { themeVars } from '../core/theme.service';
import { COURSE, UNITS } from '../core/units.data';
import { CpuStack } from './cpu-stack';

export interface PreviewFonts {
  display: string;
  body: string;
  sizes: TypeSizes;
}

/** Ancho "real" con el que se maqueta la vista previa antes de escalarla al panel. */
const VIRTUAL_WIDTH = 1280;

/**
 * Réplica a escala de la landing. Sirve de vista previa en Colores y Tipografía:
 * muestra los colores y tamaños tal como se verían en la página real.
 * Sin `colors` / `fonts` hereda los valores activos de la interfaz.
 */
@Component({
  selector: 'app-landing-preview',
  imports: [CpuStack],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style]': 'hostVars()',
    'role': 'img',
    '[class.is-fit]': 'fit()',
    '[attr.aria-label]': '"Vista previa de la página de inicio" + (vision() !== "normal" ? " simulando " + vision() : "")',
  },
  template: `
    <div class="stage">
    <div class="frame" [style.zoom]="zoom()">
      <header class="top">
        <span class="logo">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <rect x="7" y="7" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" />
            <rect x="12" y="12" width="8" height="8" fill="currentColor" />
            <path d="M11 2v5M16 2v5M21 2v5M11 25v5M16 25v5M21 25v5M2 11h5M2 16h5M2 21h5M25 11h5M25 16h5M25 21h5"
              stroke="currentColor" stroke-width="2" />
          </svg>
          Organización del Computador
        </span>
        <span class="right">
          <span class="btn btn--ghost">Contenido</span>
          <span class="btn btn--primary">Ingresar</span>
        </span>
      </header>

      <section class="hero">
        <div class="copy">
          <p class="title">Organización del Computador</p>
          <p class="sub">{{ course.description }}</p>
          <div class="cta">
            <span class="btn btn--primary btn--lg">Crear cuenta</span>
            <span class="btn btn--lg">Ver contenido</span>
          </div>
        </div>
        <div class="visual"><app-cpu-stack [labels]="false" [interactive]="false" /></div>
      </section>

      @if (!compact()) {
        <section class="content">
          <p class="h2">Contenido</p>
          <div class="deck-wrap">
            <div class="deck">
              @for (u of units.slice(0, 4).reverse(); track u.n; let i = $index) {
                <div class="card" [style.--d]="3 - i">
                  <img [src]="u.img" alt="" width="800" height="500" />
                  <div class="card-body">
                    <span class="card-n">Unidad {{ u.roman }}</span>
                    <span class="card-title">{{ u.title }}</span>
                  </div>
                </div>
              }
            </div>
            <div class="detail">
              <span class="d-kicker">Unidad I de VII</span>
              <span class="d-title">{{ units[0].title }}</span>
              <span class="card-text">{{ units[0].summary }}</span>
            </div>
            <div class="controls">
              <span class="nav">‹</span>
              @for (u of units; track u.n; let i = $index) { <span class="tab" [class.on]="i === 0">{{ u.roman }}</span> }
              <span class="nav">›</span>
            </div>
          </div>
        </section>
      }
    </div>
    </div>
  `,
  styles: `
    :host {
      /* Derivados recalculados con los colores locales */
      --line: color-mix(in srgb, var(--text) 11%, transparent);
      --line-strong: color-mix(in srgb, var(--text) 24%, transparent);
      --surface-2: color-mix(in srgb, var(--surface), var(--text) 5%);
      --accent-soft: color-mix(in srgb, var(--accent) 13%, transparent);
      --accent-glow: color-mix(in srgb, var(--accent) 38%, transparent);
      --metal-hi: color-mix(in srgb, var(--text) 62%, var(--surface));
      --metal-lo: color-mix(in srgb, var(--surface), var(--bg) 40%);
      --pattern-ink: color-mix(in srgb, var(--text) 60%, var(--accent));

      display: block;
      overflow: hidden;
      border: 1px solid var(--line-strong);
      background: var(--bg);
      color: var(--text);
      font-family: var(--font-body);
      container-type: inline-size;
    }

    /* Modo «fit»: ocupa el contenedor y escala la página entera para que quepa sin desplazamiento. */
    :host(.is-fit) {
      height: 100%; min-height: 0; min-width: 0;
      display: flex; justify-content: center; align-items: flex-start;
      border: 0; background: transparent;
    }
    :host(.is-fit) .stage {
      flex: none; width: fit-content; overflow: hidden;
      border: 1px solid var(--line-strong);
      background: var(--bg);
    }

    .frame {
      position: relative;
      width: ${VIRTUAL_WIDTH}px;
      pointer-events: none;
      user-select: none;
      isolation: isolate;
    }
    .frame::before {
      content: ''; position: absolute; inset: 0; z-index: -1;
      background: var(--pattern-ink); opacity: var(--pattern-alpha);
      -webkit-mask: url('/bg-pattern.png') center top / ${VIRTUAL_WIDTH}px auto repeat-y;
      mask: url('/bg-pattern.png') center top / ${VIRTUAL_WIDTH}px auto repeat-y;
    }

    .top {
      height: 60px; display: flex; align-items: center; justify-content: space-between;
      padding: 0 40px; border-bottom: 1px solid var(--line);
    }
    .logo { display: flex; align-items: center; gap: 10px; font-family: var(--font-display); font-weight: 600; font-size: 16px; }
    .logo svg { width: 24px; height: 24px; color: var(--accent); }
    .right { display: flex; gap: 10px; }

    .hero {
      display: grid; grid-template-columns: 1fr 1fr; align-items: center; gap: 64px;
      min-height: 560px; padding: 56px 40px;
    }
    .copy { display: grid; gap: 20px; justify-items: start; }
    .title {
      font-family: var(--font-display); font-weight: 700; line-height: 1; letter-spacing: -.035em;
      font-size: min(calc(var(--fs-title) * 1.4), 128px);
    }
    .sub { color: var(--muted); font-size: var(--fs-body); line-height: 1.6; max-width: 60ch; text-wrap: pretty; }
    .cta { display: flex; gap: 12px; margin-top: 8px; }
    .visual { height: 480px; }
    .visual app-cpu-stack { height: 100%; }

    .content { padding: 56px 40px 64px; border-top: 1px solid var(--line); }
    .h2 {
      font-family: var(--font-display); font-weight: 700; letter-spacing: -.02em;
      font-size: var(--fs-subtitle); margin-bottom: 32px;
    }
    .deck-wrap { display: grid; grid-template-columns: 460px 1fr; gap: 36px 72px; align-items: center; }
    .deck { display: grid; padding-top: 42px; }
    .card {
      grid-area: 1 / 1; display: grid; grid-template-rows: auto 1fr; background: var(--surface);
      border: 1px solid var(--line-strong); overflow: hidden; transform-origin: 50% 0;
      transform: translateY(calc(var(--d) * -14px)) scale(calc(1 - var(--d) * .045));
      filter: brightness(calc(1 - var(--d) * .1));
    }
    .card:last-child { border-color: var(--accent); }
    .card img { width: 100%; height: auto; aspect-ratio: 16 / 10; object-fit: cover; }
    .card-body { display: grid; gap: 4px; padding: 14px 18px 18px; }
    .card-n { font-size: 13px; color: var(--accent); font-weight: 600; }
    .card-title { font-family: var(--font-display); font-size: 19px; font-weight: 600; line-height: 1.2; }
    .detail { display: grid; gap: 10px; }
    .d-kicker { font-family: var(--font-mono); font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: var(--accent); }
    .d-title { font-family: var(--font-display); font-weight: 700; font-size: 38px; line-height: 1.1; letter-spacing: -.02em; }
    .controls { grid-column: 1 / -1; display: flex; align-items: center; gap: 6px; }
    .nav, .tab {
      display: grid; place-items: center; width: 46px; height: 42px; border: 1px solid var(--line-strong);
      font-family: var(--font-display); font-weight: 600; font-size: 14px; color: var(--muted);
    }
    .tab.on { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
    .card-text { color: var(--muted); font-size: var(--fs-body); line-height: 1.5; }
  `,
})
export class LandingPreview implements OnDestroy {
  private host = inject(ElementRef<HTMLElement>);

  readonly colors = input<PaletteColors | null>(null);
  readonly fonts = input<PreviewFonts | null>(null);
  readonly vision = input<VisionMode>('normal');
  /** Solo barra y banner (para la comparación de daltonismo). */
  readonly compact = input(false);
  /** Escala la página completa (ancho y alto) para que quepa en el contenedor sin desplazamiento. */
  readonly fit = input(false);

  protected units = UNITS;
  protected course = COURSE;
  protected zoom = signal(0.5);
  private observer?: ResizeObserver;

  protected hostVars = computed(() => {
    const vars: Record<string, string> = {};
    const c = this.colors();
    if (c) Object.assign(vars, themeVars(c));
    const f = this.fonts();
    if (f) {
      vars['--font-display'] = f.display;
      vars['--font-body'] = f.body;
      vars['--fs-title'] = f.sizes.title + 'px';
      vars['--fs-subtitle'] = f.sizes.subtitle + 'px';
      vars['--fs-body'] = f.sizes.body + 'px';
    }
    const v = this.vision();
    if (v !== 'normal') vars['filter'] = `url(#cvd-${v})`;
    return vars;
  });

  constructor() {
    afterNextRender(() => {
      const el = this.host.nativeElement as HTMLElement;
      const stage = el.querySelector('.stage') as HTMLElement;
      const update = () => {
        const w = el.clientWidth;
        if (w <= 0) return;
        let z = w / VIRTUAL_WIDTH;
        if (this.fit()) {
          // Alto natural de la página (sin escalar) a partir del alto actual del escenario.
          const natural = stage.clientHeight / this.zoom();
          const h = el.clientHeight;
          if (natural > 0 && h > 0) z = Math.min((w - 2) / VIRTUAL_WIDTH, (h - 2) / natural);
        }
        z = Math.round(z * 10000) / 10000;
        // Umbral para evitar oscilaciones por redondeo de píxeles entre medición y escala.
        if (z > 0 && Math.abs(z - this.zoom()) > 0.002) this.zoom.set(z);
      };
      update();
      this.observer = new ResizeObserver(update);
      this.observer.observe(el);
      // En modo fit también se recalcula si cambia el alto de la página (imágenes, fuentes…).
      if (this.fit()) this.observer.observe(stage);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
