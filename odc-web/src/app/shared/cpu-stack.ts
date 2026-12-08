import { ChangeDetectionStrategy, Component, OnDestroy, computed, input, signal } from '@angular/core';

interface Layer {
  key: 'board' | 'socket' | 'substrate' | 'die' | 'ihs';
  code: string;
  name: string;
  desc: string;
}

/** Capas de arriba hacia abajo (como se leen en la leyenda). */
const LAYERS: Layer[] = [
  { key: 'ihs', code: 'L5', name: 'IHS', desc: 'Disipador térmico integrado' },
  { key: 'die', code: 'L4', name: 'Die', desc: 'Núcleos, caché y ALU' },
  { key: 'substrate', code: 'L3', name: 'Sustrato', desc: 'Interconexión del encapsulado' },
  { key: 'socket', code: 'L2', name: 'Socket', desc: 'Matriz de contactos LGA' },
  { key: 'board', code: 'L1', name: 'Placa base', desc: 'Buses de datos, direcciones y control' },
];

/**
 * Procesador 3D despiezable hecho solo con CSS (transformaciones 3D).
 * Reacciona al puntero (paralaje), se ensambla/despieza al hacer clic y
 * resalta cada capa desde la leyenda. Usa los colores del tema activo.
 */
@Component({
  selector: 'app-cpu-stack',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.is-exploded]': 'exploded()',
    '[class.has-labels]': 'labels()',
    '[style.--rx]': 'rx() + "deg"',
    '[style.--rz]': 'rz() + "deg"',
    '(pointermove)': 'onMove($event)',
    '(pointerleave)': 'reset()',
  },
  template: `
    <div class="scene">
      <button type="button" class="rig" (click)="toggle()"
        [attr.aria-label]="exploded() ? 'Ensamblar el procesador' : 'Despiezar el procesador'"
        [attr.aria-pressed]="exploded()">
        @for (l of stackOrder; track l.key; let i = $index) {
          <span class="layer" [class]="'layer layer--' + l.key" [style.--i]="i"
            [class.is-hot]="hot() === l.key" (pointerenter)="hot.set(l.key)" (pointerleave)="hot.set(null)">
            @switch (l.key) {
              @case ('board') {
                <svg viewBox="0 0 200 200" class="pcb" aria-hidden="true">
                  <g class="trace">
                    <path d="M0 40h40l20 20h40" /><path d="M0 60h30l20 20h22" /><path d="M200 30h-50l-20 20h-12" />
                    <path d="M200 150h-40l-24-24v-8" /><path d="M40 200v-40l20-20h12" /><path d="M160 200v-30l-14-14" />
                    <path d="M0 120h22l16-16h34" /><path d="M120 0v30l10 10v20" /><path d="M80 0v26l-8 8v24" />
                    <path d="M200 90h-30l-10 10h-32" /><path d="M100 200v-46" />
                  </g>
                  <g class="trace trace--hot">
                    <path d="M0 96h46l14-14h12" /><path d="M200 70h-24l-18 18h-30" /><path d="M128 200v-34l-10-10" />
                  </g>
                  <g class="via">
                    <circle cx="40" cy="40" r="2.5" /><circle cx="150" cy="30" r="2.5" /><circle cx="160" cy="150" r="2.5" />
                    <circle cx="40" cy="160" r="2.5" /><circle cx="22" cy="120" r="2.5" /><circle cx="170" cy="90" r="2.5" />
                  </g>
                  <rect x="12" y="170" width="28" height="18" class="smd" /><rect x="166" y="12" width="22" height="14" class="smd" />
                  <text x="12" y="16" class="silk">MB REV.2024</text>
                </svg>
              }
              @case ('die') {
                <svg viewBox="0 0 100 100" aria-hidden="true">
                  @for (c of cores; track $index) {
                    <rect [attr.x]="c[0]" [attr.y]="c[1]" width="20" height="26" class="core" />
                  }
                  <rect x="8" y="70" width="84" height="20" class="cache" />
                  <text x="12" y="83" class="die-t">L3 CACHE</text>
                </svg>
              }
              @case ('ihs') {
                <span class="engrave">
                  <b>CPU</b>
                  <i>UJAP</i>
                  <i>CORE ARCH · 6º SEM</i>
                </span>
              }
            }
          </span>
        }
        <span class="shadow" aria-hidden="true"></span>
      </button>
    </div>

    @if (labels()) {
      <ol class="legend" aria-label="Capas del procesador">
        @for (l of legend; track l.key) {
          <li [class.is-hot]="hot() === l.key" (pointerenter)="hot.set(l.key)" (pointerleave)="hot.set(null)"
            (focusin)="hot.set(l.key)" (focusout)="hot.set(null)" tabindex="0">
            <span class="code" aria-hidden="true"></span>
            <span class="txt"><b>{{ l.name }}</b><small>{{ l.desc }}</small></span>
          </li>
        }
        <li class="hint" aria-hidden="true">{{ exploded() ? 'Clic en el chip para ensamblar' : 'Clic en el chip para despiezar' }}</li>
      </ol>
    }
  `,
  styles: `
    :host {
      --rx: 56deg; --rz: -38deg;
      position: relative; display: grid; grid-template-columns: 1fr; align-items: center;
      width: 100%; height: 100%; min-height: 0; container: cpu / size;
    }
    :host(.has-labels) { grid-template-columns: 1fr auto; }
    .scene {
      --gap: 1.6cqmin;
      position: relative; height: 100%; display: grid; place-items: center; perspective: 1500px; min-width: 0;
      container-type: size;
    }
    :host(.is-exploded) .scene { --gap: 8cqmin; }
    .rig {
      position: relative; width: 44cqmin; height: 44cqmin; transform-style: preserve-3d;
      transform: rotateX(var(--rx)) rotateZ(var(--rz));
      transition: transform .9s var(--ease); cursor: pointer;
    }
    .rig:focus-visible { outline: none; }
    .rig:focus-visible .layer--ihs { outline: 2px solid var(--accent); outline-offset: 6px; }

    .layer {
      --s: 1;
      position: absolute; left: 50%; top: 50%;
      width: calc(100% * var(--s)); height: calc(100% * var(--s));
      transform: translate(-50%, -50%) translateZ(calc(var(--i) * var(--gap)));
      transform-style: preserve-3d;
      transition: transform .9s var(--ease), box-shadow .3s, outline-color .3s;
      transition-delay: calc(var(--i) * 40ms);
      outline: 1px solid transparent; outline-offset: 4px;
    }
    .layer.is-hot {
      transform: translate(-50%, -50%) translateZ(calc(var(--i) * var(--gap) + 4cqmin));
      outline-color: var(--accent);
      transition-delay: 0s;
    }
    /* canto inferior: sugiere el grosor de cada pieza */
    .layer::after {
      content: ''; position: absolute; inset: 0; transform: translateZ(-1cqmin);
      background: color-mix(in srgb, var(--bg) 70%, #000); opacity: .85;
    }
    .layer > * { position: relative; z-index: 1; }

    .layer--board {
      --s: 1.62;
      background: color-mix(in srgb, var(--surface), var(--bg) 30%);
      border: 1px solid var(--line-strong);
    }
    .pcb { width: 100%; height: 100%; }
    .trace { fill: none; stroke: color-mix(in srgb, var(--text) 26%, transparent); stroke-width: 1.2; }
    .trace--hot { stroke: var(--accent); stroke-width: 1.4; filter: drop-shadow(0 0 3px var(--accent-glow)); }
    .via { fill: var(--bg); stroke: var(--muted); stroke-width: 1; }
    .smd { fill: var(--surface-2); stroke: var(--line-strong); }
    .silk { font-family: var(--font-mono); font-size: 6px; letter-spacing: .1em; fill: var(--muted); }

    .layer--socket {
      --s: 1.02;
      background:
        radial-gradient(circle, color-mix(in srgb, var(--text) 50%, transparent) 0 1.1px, transparent 1.6px) 0 0 / 7.5% 7.5%,
        var(--metal-lo);
      border: 2px solid color-mix(in srgb, var(--text) 30%, var(--surface));
    }
    .layer--substrate {
      --s: .86;
      background:
        repeating-linear-gradient(90deg, color-mix(in srgb, var(--accent) 55%, var(--surface)) 0 2px, transparent 2px 9px) top / 100% 5% no-repeat,
        repeating-linear-gradient(90deg, color-mix(in srgb, var(--accent) 55%, var(--surface)) 0 2px, transparent 2px 9px) bottom / 100% 5% no-repeat,
        var(--surface-2);
      border: 1px solid var(--line-strong);
    }
    .layer--die {
      --s: .48;
      background: color-mix(in srgb, var(--accent) 16%, var(--bg));
      border: 1px solid var(--accent);
      box-shadow: 0 0 30px 2px var(--accent-glow);
    }
    .layer--die svg { width: 100%; height: 100%; }
    .core { fill: color-mix(in srgb, var(--accent) 35%, transparent); stroke: var(--accent); stroke-width: .8; }
    .cache { fill: color-mix(in srgb, var(--accent) 60%, transparent); }
    .die-t { font-family: var(--font-mono); font-size: 6.5px; fill: var(--bg); letter-spacing: .1em; }

    .layer--ihs {
      --s: .9;
      background:
        linear-gradient(135deg, var(--metal-hi) 0%, var(--metal-lo) 38%, color-mix(in srgb, var(--metal-hi) 70%, var(--surface)) 60%, var(--metal-lo) 100%);
      border: 1px solid color-mix(in srgb, var(--text) 45%, transparent);
      display: grid; place-items: center;
    }
    .engrave {
      display: grid; justify-items: center; gap: .4cqmin; color: color-mix(in srgb, var(--bg) 75%, transparent);
      font-family: var(--font-mono); text-align: center;
    }
    .engrave b { font-family: var(--font-display); font-size: 6cqmin; letter-spacing: -.03em; line-height: 1; }
    .engrave i { font-style: normal; font-size: 1.6cqmin; letter-spacing: .18em; }

    .shadow {
      position: absolute; left: 50%; top: 50%; width: 190%; height: 190%;
      transform: translate(-50%, -50%) translateZ(-8cqmin);
      background: radial-gradient(closest-side, color-mix(in srgb, var(--accent) 12%, transparent), transparent 70%);
      pointer-events: none;
    }

    .legend {
      display: grid; gap: 2px; align-self: center; width: clamp(150px, 30cqw, 220px);
      font-size: 12px; counter-reset: l;
    }
    .legend li {
      display: grid; grid-template-columns: auto 1fr; gap: 10px; align-items: start;
      padding: 7px 8px 7px 0; border-top: 1px solid var(--line); cursor: default;
      transition: padding .25s var(--ease), border-color .25s;
    }
    .legend li:focus-visible { outline-offset: -2px; }
    .legend li.is-hot { padding-left: 8px; border-top-color: var(--accent); }
    .legend .code { width: 8px; height: 8px; margin-top: 5px; border: 1.5px solid var(--accent); transition: background-color .2s; }
    .legend li.is-hot .code { background: var(--accent); }
    .legend .txt { display: grid; line-height: 1.3; }
    .legend b { font-family: var(--font-display); font-weight: 600; font-size: 13px; }
    .legend small { color: var(--muted); font-size: 11px; }
    .legend .hint {
      border-top: 0; padding-top: 10px; display: block;
      font-family: var(--font-mono); font-size: 9.5px; letter-spacing: .14em; text-transform: uppercase; color: var(--muted);
    }

    @container cpu (max-width: 460px) {
      /* (el contenedor no puede cambiar su propia rejilla: la leyenda sale del flujo) */
      .legend {
        position: absolute; left: 0; right: 0; bottom: 0;
        width: auto; display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 14px;
      }
      .legend li { border: 0; padding: 4px 0; grid-template-columns: auto auto; gap: 6px; }
      .legend li.is-hot { padding-left: 0; }
      .legend small, .legend .hint { display: none; }
    }
    @media (prefers-reduced-motion: reduce) {
      .rig, .layer { transition: none; }
    }
  `,
})
export class CpuStack implements OnDestroy {
  readonly labels = input(true);
  readonly interactive = input(true);

  protected legend = LAYERS;
  protected stackOrder = [...LAYERS].reverse(); // de abajo (placa) hacia arriba (IHS)
  protected cores = [[8, 8], [40, 8], [72, 8], [8, 38], [40, 38], [72, 38]];

  protected exploded = signal(false);
  protected hot = signal<Layer['key'] | null>(null);
  private tx = signal(0);
  private ty = signal(0);

  protected rx = computed(() => 56 - this.ty() * 10);
  protected rz = computed(() => -38 + this.tx() * 16);

  private timer = setTimeout(() => this.exploded.set(true), 650);
  private raf = 0;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  toggle(): void {
    this.exploded.update(v => !v);
  }

  explode(v: boolean): void {
    this.exploded.set(v);
  }

  protected onMove(e: PointerEvent): void {
    if (!this.interactive() || this.reduced || e.pointerType === 'touch') return;
    const el = e.currentTarget as HTMLElement;
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      this.tx.set(((e.clientX - r.left) / r.width - 0.5) * 2);
      this.ty.set(((e.clientY - r.top) / r.height - 0.5) * 2);
    });
  }

  protected reset(): void {
    cancelAnimationFrame(this.raf);
    this.tx.set(0);
    this.ty.set(0);
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
    cancelAnimationFrame(this.raf);
  }
}
