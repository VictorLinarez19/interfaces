import {
  ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterNextRender, computed, inject, input, signal,
} from '@angular/core';
import { MATERIA, UNIDADES } from '../datos/materia';
import { ColoresPaleta, TamanosTexto } from '../datos/modelos';
import { variablesTema } from '../servicios/tema.service';
import { ModoVision } from '../utilidades/color';
import { Procesador3d } from './procesador-3d';

/** Fuentes y tamaños que se quieren probar en la vista previa. */
export interface FuentesVistaPrevia {
  titulos: string;
  parrafos: string;
  tamanos: TamanosTexto;
}

/** Ancho "real" con el que se dibuja la página antes de achicarla para que quepa en el panel. */
const ANCHO_VIRTUAL = 1280;

/**
 * VISTA PREVIA DEL INICIO
 * Copia en miniatura de la página de inicio. Se usa en Colores y en Tipografía
 * para ver cómo quedarían los cambios antes de guardarlos.
 * Si no recibe colores o fuentes, usa los que están activos en la página.
 */
@Component({
  selector: 'app-vista-previa',
  imports: [Procesador3d],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style]': 'variables()',
    'role': 'img',
    '[class.is-fit]': 'ajustar()',
    '[attr.aria-label]': '"Vista previa de la página de inicio" + (vision() !== "normal" ? " simulando " + vision() : "")',
  },
  template: `
    <div class="stage">
    <div class="frame" [style.zoom]="escala()">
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
          <p class="sub">{{ materia.descripcion }}</p>
          <div class="cta">
            <span class="btn btn--primary btn--lg">Crear cuenta</span>
            <span class="btn btn--lg">Ver contenido</span>
          </div>
        </div>
        <div class="visual"><app-procesador-3d [conLeyenda]="false" [interactivo]="false" /></div>
      </section>

      @if (!compacta()) {
        <section class="content">
          <p class="h2">Contenido</p>
          <div class="carrusel">
            <div class="pista">
              @for (u of unidades.slice(0, 2); track u.numero) {
                <div class="diapositiva">
                  <img [src]="u.imagen" alt="" width="800" height="500" />
                  <div class="texto">
                    <span class="numero">Unidad {{ u.romano }}</span>
                    <span class="titulo-unidad">{{ u.titulo }}</span>
                    <span class="resumen">{{ u.resumen }}</span>
                  </div>
                </div>
              }
            </div>
            <span class="flecha">→</span>
          </div>
          <!-- Selector de unidad (solo de muestra) -->
          <div class="selector">
            <span class="selector-boton">
              <span class="selector-num">{{ unidades[0].romano }}</span>
              <span class="selector-titulo">{{ unidades[0].titulo }}</span>
              <span class="selector-total">1/{{ unidades.length }}</span>
              <span class="selector-icono">⌄</span>
            </span>
          </div>
        </section>
      }
    </div>
    </div>
  `,
  styles: `
    :host {
      /* Variables derivadas: se recalculan con los colores de prueba */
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

    /* Modo "ajustar": ocupa el contenedor y achica la página entera para que quepa sin desplazamiento. */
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
      width: ${ANCHO_VIRTUAL}px;
      pointer-events: none;
      user-select: none;
      isolation: isolate;
    }
    .frame::before {
      content: ''; position: absolute; inset: 0; z-index: -1;
      background: var(--pattern-ink); opacity: var(--pattern-alpha);
      -webkit-mask: url('/imagenes/fondo.png') center top / ${ANCHO_VIRTUAL}px auto repeat-y;
      mask: url('/imagenes/fondo.png') center top / ${ANCHO_VIRTUAL}px auto repeat-y;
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
    .visual app-procesador-3d { height: 100%; }

    .content { padding: 56px 40px 64px; border-top: 1px solid var(--line); }
    .h2 {
      font-family: var(--font-display); font-weight: 700; letter-spacing: -.02em;
      font-size: var(--fs-subtitle); margin-bottom: 32px;
    }
    /* Carrusel: una unidad grande y la siguiente asomándose por la derecha */
    .carrusel { position: relative; margin: 0 -40px; overflow: hidden; }
    .pista { display: grid; grid-auto-flow: column; grid-auto-columns: 900px; gap: 24px; padding: 0 40px; }
    .diapositiva { position: relative; aspect-ratio: 16 / 8.5; overflow: hidden; border: 1px solid var(--line-strong); background: var(--surface); }
    .diapositiva:first-child { border-color: var(--accent); }
    .diapositiva:not(:first-child) { opacity: .5; transform: scale(.94); transform-origin: left center; }
    .diapositiva img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .diapositiva::after {
      content: ''; position: absolute; inset: 0;
      background: linear-gradient(to top, color-mix(in srgb, var(--bg) 92%, transparent) 0%, color-mix(in srgb, var(--bg) 40%, transparent) 45%, transparent 75%);
    }
    .texto { position: absolute; left: 0; right: 0; bottom: 0; z-index: 1; display: grid; gap: 8px; justify-items: start; padding: 40px; }
    .numero { font-family: var(--font-mono); font-size: 12px; letter-spacing: .14em; text-transform: uppercase; padding: 5px 10px; background: var(--accent); color: var(--on-accent); font-weight: 600; }
    .titulo-unidad { font-family: var(--font-display); font-weight: 700; font-size: 46px; line-height: 1.05; letter-spacing: -.02em; max-width: 20ch; }
    .resumen { color: var(--muted); font-size: var(--fs-body); line-height: 1.5; max-width: 52ch; }
    .selector { display: flex; justify-content: center; margin-top: 14px; }
    .selector-boton { display: inline-flex; align-items: center; gap: 12px; height: 46px; padding: 0 14px 0 6px; background: var(--surface); border: 1px solid var(--line-strong); }
    .selector-num { display: grid; place-items: center; min-width: 40px; height: 34px; background: var(--accent); color: var(--on-accent); font-family: var(--font-display); font-weight: 700; font-size: 14px; }
    .selector-titulo { font-family: var(--font-display); font-weight: 600; font-size: 15px; }
    .selector-total { font-family: var(--font-mono); font-size: 11px; color: var(--muted); }
    .selector-icono { color: var(--muted); line-height: 1; margin-top: -6px; }
    .flecha {
      position: absolute; right: 20px; top: calc(50% - 29px); width: 58px; height: 58px; border-radius: 50%;
      display: grid; place-items: center; background: var(--accent); color: var(--on-accent); font-size: 26px; line-height: 1;
    }
  `,
})
export class VistaPrevia implements OnDestroy {
  private elemento = inject(ElementRef<HTMLElement>);

  /** Colores a probar (si no se dan, usa los de la página). */
  readonly colores = input<ColoresPaleta | null>(null);
  /** Fuentes a probar (si no se dan, usa las de la página). */
  readonly fuentes = input<FuentesVistaPrevia | null>(null);
  /** Simular daltonismo. */
  readonly vision = input<ModoVision>('normal');
  /** Solo barra y banner (para la comparación de daltonismo). */
  readonly compacta = input(false);
  /** Achicar la página entera para que quepa completa en el panel, sin desplazamiento. */
  readonly ajustar = input(false);

  protected unidades = UNIDADES;
  protected materia = MATERIA;
  /** Cuánto se achica la página (0.5 = a la mitad). */
  protected escala = signal(0.5);
  private vigia?: ResizeObserver;

  /** Variables CSS que se ponen en este componente para que use los colores/fuentes de prueba. */
  protected variables = computed(() => {
    const variables: Record<string, string> = {};
    const c = this.colores();
    if (c) Object.assign(variables, variablesTema(c));
    const f = this.fuentes();
    if (f) {
      variables['--font-display'] = f.titulos;
      variables['--font-body'] = f.parrafos;
      variables['--fs-title'] = f.tamanos.titulo + 'px';
      variables['--fs-subtitle'] = f.tamanos.subtitulo + 'px';
      variables['--fs-body'] = f.tamanos.parrafo + 'px';
    }
    const v = this.vision();
    if (v !== 'normal') variables['filter'] = `url(#daltonismo-${v})`;
    return variables;
  });

  constructor() {
    afterNextRender(() => {
      const anfitrion = this.elemento.nativeElement as HTMLElement;
      const escenario = anfitrion.querySelector('.stage') as HTMLElement;
      /** Calcula la escala para que la página quepa en el espacio disponible. */
      const recalcular = () => {
        const ancho = anfitrion.clientWidth;
        if (ancho <= 0) return;
        let escala = ancho / ANCHO_VIRTUAL;
        if (this.ajustar()) {
          // Alto real de la página (sin achicar), calculado desde el alto actual.
          const altoReal = escenario.clientHeight / this.escala();
          const alto = anfitrion.clientHeight;
          if (altoReal > 0 && alto > 0) escala = Math.min((ancho - 2) / ANCHO_VIRTUAL, (alto - 2) / altoReal);
        }
        escala = Math.round(escala * 10000) / 10000;
        // Solo se actualiza si el cambio es notable (evita temblores por redondeo de píxeles).
        if (escala > 0 && Math.abs(escala - this.escala()) > 0.002) this.escala.set(escala);
      };
      recalcular();
      this.vigia = new ResizeObserver(recalcular);
      this.vigia.observe(anfitrion);
      // Al ajustar, también se recalcula si cambia el alto de la página (cargan imágenes, fuentes...).
      if (this.ajustar()) this.vigia.observe(escenario);
    });
  }

  ngOnDestroy(): void {
    this.vigia?.disconnect();
  }
}
