import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, signal, viewChild,
} from '@angular/core';
import { Unidad } from '../datos/materia';
import { Icono } from './icono';

/** Distancia mínima (px) que hay que arrastrar con el mouse para pasar a otra unidad. */
const ARRASTRE_MINIMO = 60;

/**
 * CARRUSEL DE UNIDADES (sección "Contenido" del inicio)
 * Las unidades van en una fila que ocupa todo el ancho de la pantalla.
 * · En celular se desliza con el dedo; en computadora, arrastrando con el mouse.
 * · Las flechas de los lados pasan a la unidad anterior o siguiente.
 * · El selector de abajo abre la lista de unidades para saltar directo a cualquiera.
 * El deslizamiento lo hace el propio navegador (scroll con "scroll-snap"),
 * así que funciona igual con dedo, mouse, teclado o trackpad.
 */
@Component({
  selector: 'app-carrusel-unidades',
  imports: [Icono],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'alClicFuera($event)',
    '(document:keydown.escape)': 'listaAbierta.set(false)',
  },
  template: `
    <div class="carrusel" [class.visible]="visible()" [class.entrando]="entrando()">
      <!-- La "pista" es la fila que se desliza -->
      <div #pista class="pista" [class.arrastrando]="arrastrando()" tabindex="0"
        role="region" aria-roledescription="carrusel" aria-label="Unidades de la materia"
        (scroll)="alDesplazar()" (keydown)="alPresionarTecla($event)"
        (pointerdown)="alPresionar($event)" (pointermove)="alArrastrar($event)"
        (pointerup)="alSoltar($event)" (pointercancel)="alSoltar($event)">
        @for (u of unidades(); track u.numero; let i = $index) {
          <article class="diapositiva" [class.es-actual]="i === actual()" [style.--orden]="i"
            [attr.aria-label]="'Unidad ' + u.romano + ' de ' + unidades().length">
            <img [src]="u.imagen" alt="" draggable="false" width="800" height="500" [attr.loading]="i < 2 ? 'eager' : 'lazy'" />
            <div class="texto">
              <span class="numero">Unidad {{ u.romano }}</span>
              <h3 class="titulo">{{ u.titulo }}</h3>
              <p class="resumen">{{ u.resumen }}</p>
            </div>
          </article>
        }
      </div>

      <!-- Flechas: se ocultan al llegar al principio o al final -->
      <button type="button" class="flecha flecha--izq" [class.oculta]="actual() === 0"
        (click)="irA(actual() - 1)" aria-label="Unidad anterior">
        <app-icono nombre="flecha-izq" [grosor]="2" />
      </button>
      <button type="button" class="flecha flecha--der" [class.oculta]="actual() === unidades().length - 1"
        (click)="irA(actual() + 1)" aria-label="Unidad siguiente">
        <app-icono nombre="flecha" [grosor]="2" />
      </button>

    </div>

    <!-- Selector: salta directo a cualquier unidad sin pasar una por una -->
    <div class="selector" [class.visible]="visible()">
      <button #botonSelector type="button" class="selector-boton" (click)="alternarLista()"
        aria-haspopup="listbox" [attr.aria-expanded]="listaAbierta()" aria-controls="lista-unidades">
        <span class="selector-num">{{ unidadActual().romano }}</span>
        <span class="selector-titulo">{{ unidadActual().titulo }}</span>
        <span class="selector-total">{{ actual() + 1 }}/{{ unidades().length }}</span>
        <app-icono nombre="abajo" class="selector-icono" [grosor]="2" />
      </button>

      @if (listaAbierta()) {
        <ul class="lista" id="lista-unidades" role="listbox" aria-label="Elegir unidad"
          [attr.aria-activedescendant]="'opcion-unidad-' + resaltada()" tabindex="-1" #lista
          (keydown)="alTeclearEnLista($event)">
          @for (u of unidades(); track u.numero; let i = $index) {
            <li role="option" class="opcion" [id]="'opcion-unidad-' + i"
              [attr.aria-selected]="i === actual()" [class.resaltada]="i === resaltada()"
              (click)="elegir(i)" (pointerenter)="resaltada.set(i)">
              <img [src]="u.imagen" alt="" width="64" height="40" loading="lazy" />
              <span class="opcion-num">{{ u.romano }}</span>
              <span class="opcion-titulo">{{ u.titulo }}</span>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: `
    /* El carrusel se sale del margen de la sección para llegar a los bordes de la pantalla. */
    :host {
      display: block; margin-inline: calc(-1 * var(--gutter));
      /* Alto máximo de la tarjeta: lo que queda de pantalla bajo la barra, el título y el selector,
         para que al pulsar «Contenido» se vea entera sin bajar. */
      --alto-libre: calc(100svh - var(--topbar-h) - var(--alto-cabecera, 96px) - 92px);
    }
    .carrusel { position: relative; }

    /* ------------------------------------------------ pista */
    .pista {
      position: relative;
      display: grid;
      grid-auto-flow: column;
      /* Ancho = el que cabe a lo alto, conservando la proporción 16:8.5 de la tarjeta */
      grid-auto-columns: min(76vw, 1000px, max(240px, var(--alto-libre)) * 16 / 8.5);
      gap: clamp(14px, 2vw, 24px);
      padding: 6px var(--gutter) 10px;
      overflow-x: auto;
      scroll-snap-type: x mandatory;          /* al soltar, se acomoda en una unidad */
      scroll-padding-inline: var(--gutter);
      scroll-behavior: smooth;
      overscroll-behavior-x: contain;
      scrollbar-width: none;                  /* sin barra de desplazamiento visible */
      cursor: grab;
      outline: none;
    }
    .pista::-webkit-scrollbar { display: none; }
    .pista:focus-visible .es-actual { outline: 2px solid var(--accent); outline-offset: 4px; }
    /* Mientras se arrastra con el mouse, sin imán ni suavizado (sigue a la mano). */
    .pista.arrastrando { scroll-snap-type: none; scroll-behavior: auto; cursor: grabbing; user-select: none; }

    /* ------------------------------------------------ diapositivas */
    .diapositiva {
      position: relative;
      aspect-ratio: 16 / 8.5;
      scroll-snap-align: start;
      overflow: hidden;
      background: var(--surface);
      border: 1px solid var(--line-strong);
      opacity: .5;
      transform: scale(.94);
      transform-origin: left center;
      transition: opacity .5s ease, transform .6s var(--ease), border-color .4s;
    }
    .diapositiva.es-actual { opacity: 1; transform: none; border-color: var(--accent); }
    .diapositiva img {
      position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;
      transform: scale(1.08);
      transition: transform 1.2s var(--ease);
      pointer-events: none;
    }
    .diapositiva.es-actual img { transform: scale(1); }
    /* Degradado para que el texto se lea sobre la foto */
    .diapositiva::after {
      content: ''; position: absolute; inset: 0;
      background: linear-gradient(to top, color-mix(in srgb, var(--bg) 92%, transparent) 0%, color-mix(in srgb, var(--bg) 40%, transparent) 45%, transparent 75%);
    }
    .texto {
      position: absolute; left: 0; right: 0; bottom: 0; z-index: 1;
      display: grid; gap: 8px; justify-items: start;
      padding: clamp(18px, 3.5vw, 44px);
    }
    .numero {
      font-family: var(--font-mono); font-size: 12px; letter-spacing: .14em; text-transform: uppercase;
      padding: 5px 10px; background: var(--accent); color: var(--on-accent); font-weight: 600;
    }
    .titulo {
      font-family: var(--font-display); font-weight: 700; letter-spacing: -.02em; line-height: 1.05;
      font-size: clamp(24px, 3.6vw, 48px); max-width: 20ch; text-wrap: balance;
    }
    .resumen { color: var(--muted); font-size: var(--t-body); line-height: 1.5; max-width: 52ch; }
    /* El texto entra deslizándose cuando la unidad pasa a ser la actual */
    .diapositiva .texto > * { opacity: 0; transform: translateX(28px); transition: opacity .5s ease, transform .6s var(--ease); }
    .diapositiva.es-actual .texto > * { opacity: 1; transform: none; }
    .diapositiva.es-actual .titulo { transition-delay: .08s; }
    .diapositiva.es-actual .resumen { transition-delay: .16s; }

    /* Entrada: la primera vez que se ve la sección, las unidades llegan desde la derecha. */
    .carrusel:not(.visible) .diapositiva { opacity: 0; transform: translateX(120px); }
    .carrusel.entrando .diapositiva { transition-delay: calc(var(--orden) * 90ms), calc(var(--orden) * 90ms), 0s; }

    /* ------------------------------------------------ flechas */
    .flecha {
      position: absolute; top: 30%; z-index: 2; /* a media foto, por encima del texto */
      width: 58px; height: 58px; border-radius: 50%;
      display: grid; place-items: center;
      box-shadow: 0 14px 30px -12px rgb(0 0 0 / .6);
      transition: transform .25s var(--ease), opacity .3s, background-color .2s;
    }
    .flecha app-icono { width: 22px; height: 22px; }
    .flecha:hover { transform: scale(1.08); }
    .flecha:focus-visible { outline: 2px solid var(--text); outline-offset: 3px; }
    .flecha--der { right: max(12px, calc(var(--gutter) / 2)); background: var(--accent); color: var(--on-accent); }
    .flecha--izq {
      left: max(12px, calc(var(--gutter) / 2));
      background: color-mix(in srgb, var(--surface) 90%, transparent); color: var(--text);
      border: 1px solid var(--line-strong);
    }
    .flecha.oculta { opacity: 0; pointer-events: none; transform: scale(.8); }

    /* ------------------------------------------------ selector de unidad */
    .selector {
      position: relative; display: flex; justify-content: center;
      margin-top: 14px; padding-inline: var(--gutter);
      opacity: 0; transform: translateY(10px); transition: opacity .5s ease .5s, transform .5s var(--ease) .5s;
    }
    .selector.visible { opacity: 1; transform: none; }
    .selector-boton {
      display: inline-flex; align-items: center; gap: 12px; max-width: 100%;
      height: 46px; padding: 0 14px 0 6px;
      background: var(--surface); border: 1px solid var(--line-strong); color: var(--text);
      transition: border-color .2s;
    }
    .selector-boton:hover, .selector-boton[aria-expanded='true'] { border-color: var(--accent); }
    .selector-boton:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    .selector-num {
      display: grid; place-items: center; min-width: 40px; height: 34px; padding: 0 6px;
      background: var(--accent); color: var(--on-accent);
      font-family: var(--font-display); font-weight: 700; font-size: 14px;
    }
    .selector-titulo { font-family: var(--font-display); font-weight: 600; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
    .selector-total { font-family: var(--font-mono); font-size: 11px; color: var(--muted); letter-spacing: .06em; }
    .selector-icono { width: 16px; height: 16px; color: var(--muted); transition: transform .25s var(--ease); }
    .selector-boton[aria-expanded='true'] .selector-icono { transform: rotate(180deg); }

    /* La lista se abre hacia arriba, sobre las tarjetas, para no salirse de la pantalla. */
    .lista {
      position: absolute; bottom: calc(100% + 8px); left: 50%; translate: -50% 0; z-index: 5;
      width: min(440px, calc(100vw - 24px)); max-height: min(420px, calc(100svh - var(--topbar-h) - 90px));
      overflow-y: auto; padding: 6px;
      display: grid; gap: 2px;
      background: var(--surface); border: 1px solid var(--line-strong);
      box-shadow: 0 24px 50px -20px rgb(0 0 0 / .6);
      animation: lista-entra .22s var(--ease) both;
      outline: none;
    }
    @keyframes lista-entra { from { opacity: 0; transform: translateY(8px); } }
    .opcion {
      display: grid; grid-template-columns: 64px 40px minmax(0, 1fr); align-items: center; gap: 10px;
      padding: 6px; cursor: pointer; border: 1px solid transparent;
    }
    .opcion img { width: 64px; height: 40px; object-fit: cover; }
    .opcion-num { font-family: var(--font-display); font-weight: 700; font-size: 14px; color: var(--accent); text-align: center; }
    .opcion-titulo { font-size: 14px; line-height: 1.25; }
    .opcion.resaltada { background: var(--accent-soft); }
    .opcion[aria-selected='true'] { border-color: var(--accent); }

    /* ------------------------------------------------ celular */
    @media (max-width: 700px) {
      .pista { grid-auto-columns: min(84vw, max(240px, var(--alto-libre)) * 4 / 5); }
      .diapositiva { aspect-ratio: 4 / 5; }
      .flecha { width: 46px; height: 46px; top: 24%; }
      .flecha app-icono { width: 18px; height: 18px; }
      .selector-boton { height: 42px; gap: 10px; }
      .selector-titulo { font-size: 14px; }
    }
    @media (prefers-reduced-motion: reduce) {
      .pista { scroll-behavior: auto; }
      .diapositiva, .diapositiva img, .diapositiva .texto > * { transition: none; }
    }
  `,
})
export class CarruselUnidades {
  readonly unidades = input.required<Unidad[]>();

  /** Índice de la unidad que se está viendo. */
  protected actual = signal(0);
  /** Se vuelve true la primera vez que la sección aparece en pantalla (para la animación de entrada). */
  protected visible = signal(false);
  /** true solo durante la animación de entrada (las unidades llegan una tras otra). */
  protected entrando = signal(false);
  protected arrastrando = signal(false);
  /** Lista de unidades del selector. */
  protected listaAbierta = signal(false);
  /** Opción resaltada en la lista (con el mouse o las flechas del teclado). */
  protected resaltada = signal(0);
  protected unidadActual = computed(() => this.unidades()[this.actual()]);

  private host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private lista = viewChild<ElementRef<HTMLElement>>('lista');
  private botonSelector = viewChild.required<ElementRef<HTMLElement>>('botonSelector');

  private pista = viewChild.required<ElementRef<HTMLElement>>('pista');
  /** Datos del arrastre con mouse: dónde empezó y desde qué unidad. */
  private arrastre: { x: number; scroll: number; desde: number; movido: boolean } | null = null;

  constructor() {
    const alDestruir = inject(DestroyRef);
    afterNextRender(() => {
      // IntersectionObserver avisa cuando el carrusel entra en la pantalla.
      const vigia = new IntersectionObserver(entradas => {
        if (!entradas.some(e => e.isIntersecting)) return;
        this.entrando.set(true);
        this.visible.set(true);
        vigia.disconnect();
        setTimeout(() => this.entrando.set(false), 1500);
      }, { threshold: 0.2 });
      vigia.observe(this.pista().nativeElement);
      alDestruir.onDestroy(() => vigia.disconnect());
    });
  }

  /* ------------------------------------------------ selector */

  protected alternarLista(): void {
    if (this.listaAbierta()) { this.listaAbierta.set(false); return; }
    this.resaltada.set(this.actual());
    this.listaAbierta.set(true);
    // Foco en la lista para poder elegir con el teclado.
    setTimeout(() => {
      const lista = this.lista()?.nativeElement;
      lista?.focus();
      lista?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
    });
  }

  protected elegir(i: number): void {
    this.listaAbierta.set(false);
    this.irA(i);
    this.botonSelector().nativeElement.focus();
  }

  protected alTeclearEnLista(e: KeyboardEvent): void {
    const total = this.unidades().length;
    const mover: Record<string, number> = {
      ArrowDown: this.resaltada() + 1, ArrowUp: this.resaltada() - 1, Home: 0, End: total - 1,
    };
    if (e.key in mover) {
      e.preventDefault();
      this.resaltada.set(Math.max(0, Math.min(total - 1, mover[e.key])));
      this.lista()?.nativeElement.querySelector(`#opcion-unidad-${this.resaltada()}`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.elegir(this.resaltada());
    } else if (e.key === 'Tab') {
      this.listaAbierta.set(false);
    }
  }

  /** Un clic fuera del selector cierra la lista. */
  protected alClicFuera(e: MouseEvent): void {
    if (this.listaAbierta() && !this.host.querySelector('.selector')?.contains(e.target as Node)) this.listaAbierta.set(false);
  }

  /** Desliza la pista hasta la unidad `i`. */
  protected irA(i: number): void {
    const pista = this.pista().nativeElement;
    const total = this.unidades().length;
    const destino = Math.max(0, Math.min(total - 1, i));
    const diapositiva = pista.children[destino] as HTMLElement;
    const margen = parseFloat(getComputedStyle(pista).paddingLeft);
    pista.scrollTo({ left: diapositiva.offsetLeft - margen, behavior: 'smooth' });
    this.actual.set(destino);
  }

  /** Mientras la pista se desliza, calcula qué unidad quedó al frente. */
  protected alDesplazar(): void {
    if (this.arrastrando()) return;
    const pista = this.pista().nativeElement;
    const total = this.unidades().length;
    // Si llegó al final, la actual es la última (aunque no quede pegada a la izquierda).
    if (pista.scrollLeft >= pista.scrollWidth - pista.clientWidth - 2) {
      this.actual.set(total - 1);
      return;
    }
    const primera = pista.children[0] as HTMLElement;
    const segunda = pista.children[1] as HTMLElement | undefined;
    const paso = segunda ? segunda.offsetLeft - primera.offsetLeft : primera.offsetWidth;
    this.actual.set(Math.max(0, Math.min(total - 1, Math.round(pista.scrollLeft / paso))));
  }

  protected alPresionarTecla(e: KeyboardEvent): void {
    if (e.key === 'ArrowRight') { e.preventDefault(); this.irA(this.actual() + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); this.irA(this.actual() - 1); }
  }

  /* ------------------------------------------------ arrastre con mouse
     (con el dedo no hace falta: el navegador ya desliza solo) */

  protected alPresionar(e: PointerEvent): void {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    this.arrastre = { x: e.clientX, scroll: this.pista().nativeElement.scrollLeft, desde: this.actual(), movido: false };
  }

  protected alArrastrar(e: PointerEvent): void {
    if (!this.arrastre) return;
    const distancia = e.clientX - this.arrastre.x;
    if (!this.arrastre.movido && Math.abs(distancia) < 5) return; // un clic normal no es arrastre
    if (!this.arrastre.movido) {
      this.arrastre.movido = true;
      this.arrastrando.set(true);
      this.pista().nativeElement.setPointerCapture(e.pointerId);
    }
    this.pista().nativeElement.scrollLeft = this.arrastre.scroll - distancia;
  }

  protected alSoltar(e: PointerEvent): void {
    if (!this.arrastre) return;
    const { x, desde, movido } = this.arrastre;
    this.arrastre = null;
    if (!movido) return;
    this.arrastrando.set(false);
    const distancia = e.clientX - x;
    // Arrastró lo suficiente: pasa a la siguiente o a la anterior. Si no, vuelve a la misma.
    if (distancia < -ARRASTRE_MINIMO) this.irA(desde + 1);
    else if (distancia > ARRASTRE_MINIMO) this.irA(desde - 1);
    else this.irA(desde);
  }
}
