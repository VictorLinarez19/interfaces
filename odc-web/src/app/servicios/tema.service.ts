import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { ColoresPaleta, Paleta, RolColor } from '../datos/modelos';
import {
  TipoContraste, contraste, corregirContraste, cumpleContraste, hexAHsl, hslAHex, luminancia, mejorTinta, mezclar,
} from '../utilidades/color';
import { AlmacenamientoService, crearId, fechaActual } from './almacenamiento.service';

const CLAVE_PALETAS = 'paletas';
const CLAVE_ACTIVA = 'paleta.activa';
const CLAVE_NOCTURNO = 'nocturno';
/** Variables ya calculadas. Las lee el script de src/index.html antes de que cargue Angular. */
const CLAVE_VARIABLES = 'tema.variables';

export const ID_PALETA_PREDETERMINADA = 'pal_space_cadet';

/** Paletas que trae la aplicación la primera vez. */
const PALETAS_INICIALES: Paleta[] = [
  {
    id: ID_PALETA_PREDETERMINADA,
    nombre: 'Space Cadet',
    colores: { fondo: '#1e223d', superficie: '#2a2f52', texto: '#e6d5b7', acento: '#f54f1b', secundario: '#aeb0c8' },
    creada: '2026-01-15T12:00:00.000Z',
    actualizada: '2026-01-15T12:00:00.000Z',
    bloqueada: true,
  },
  {
    id: 'pal_fever',
    nombre: 'Fever',
    colores: { fondo: '#0a0807', superficie: '#1d1512', texto: '#fcf5af', acento: '#e44f0a', secundario: '#f0a533' },
    creada: '2026-01-15T12:05:00.000Z',
    actualizada: '2026-01-15T12:05:00.000Z',
  },
  {
    id: 'pal_grafito',
    nombre: 'Grafito',
    colores: { fondo: '#0b0d10', superficie: '#191e24', texto: '#f2f3f0', acento: '#d7ff3f', secundario: '#89939f' },
    creada: '2026-01-15T12:10:00.000Z',
    actualizada: '2026-01-15T12:10:00.000Z',
  },
];

/* =====================================================================
   MODO DÍA
   ===================================================================== */

/** Versión clara de una paleta: mismo tono y acento, fondo claro y contraste corregido. */
export function versionDia(c: ColoresPaleta): ColoresPaleta {
  const [h, s] = hexAHsl(c.fondo);
  const sat = Math.min(s, 0.35);
  const fondo = hslAHex([h, sat, 0.96]);
  const superficie = '#ffffff';
  const texto = luminancia(c.fondo) < 0.2 ? c.fondo : hslAHex([h, sat, 0.14]);
  const acento = corregirContraste(c.acento, [fondo, superficie], 3) ?? c.acento;
  const secundario = corregirContraste(hslAHex([h, sat, 0.42]), [fondo, superficie], 4.5) ?? texto;
  return { fondo, superficie, texto, acento, secundario };
}

/* =====================================================================
   MODO NOCHE (guía de Material Design para modo oscuro)
   · nunca negro puro: el fondo no baja de #121212;
   · la superficie es un poco más clara que el fondo;
   · el texto no es blanco puro (contraste máximo ~15.8:1, sin "halo");
   · los acentos muy saturados se apagan un poco;
   · todo sigue cumpliendo WCAG AA (4.5:1 texto, 3:1 componentes).
   ===================================================================== */
const LUZ_MINIMA_FONDO = 0.071; // luminosidad de #121212
const LUZ_MAXIMA_FONDO = 0.22;
const CONTRASTE_MAXIMO_TEXTO = 15.8;

/** Cambio automático que se le hizo a un color al pasarlo a modo noche (se muestra al profesor). */
export interface AjusteNocturno { rol: RolColor; antes: string; despues: string; motivo: string }

/** Versión nocturna de una paleta, junto con la lista de cambios que se le hicieron. */
export function ajustarNocturno(c: ColoresPaleta): { colores: ColoresPaleta; ajustes: AjusteNocturno[] } {
  const ajustes: AjusteNocturno[] = [];
  const anotar = (rol: RolColor, despues: string, motivo: string) => {
    if (despues.toLowerCase() !== c[rol].toLowerCase()) ajustes.push({ rol, antes: c[rol], despues, motivo });
    return despues;
  };

  // Fondo: oscuro, pero nunca negro puro. Si la paleta es clara se oscurece manteniendo el tono.
  const [fh, fs, fl] = hexAHsl(c.fondo);
  let fondo = c.fondo;
  let motivoFondo = '';
  if (fl > 0.5) { fondo = hslAHex([fh, Math.min(fs, 0.35), 0.1]); motivoFondo = 'Paleta clara: se oscurece.'; }
  else if (fl < LUZ_MINIMA_FONDO) { fondo = hslAHex([fh, fs, LUZ_MINIMA_FONDO]); motivoFondo = 'Sin negro puro (mín. #121212).'; }
  else if (fl > LUZ_MAXIMA_FONDO) { fondo = hslAHex([fh, fs, LUZ_MAXIMA_FONDO]); motivoFondo = 'Demasiado claro: se oscurece.'; }
  if (fs > 0.6 && hexAHsl(fondo)[2] <= LUZ_MAXIMA_FONDO) {
    fondo = hslAHex([fh, 0.45, hexAHsl(fondo)[2]]);
    motivoFondo ||= 'Muy saturado: se apaga.';
  }
  fondo = anotar('fondo', fondo, motivoFondo);

  // Superficie: un poco más clara que el fondo, sin pasarse.
  const luzSuperficie = hexAHsl(c.superficie)[2];
  const luzFondo = hexAHsl(fondo)[2];
  const superficie = luzSuperficie > luzFondo + 0.015 && luzSuperficie < luzFondo + 0.2
    ? anotar('superficie', c.superficie, '')
    : anotar('superficie', mezclar(fondo, '#ffffff', 0.07), 'Más clara que el fondo (elevación).');

  // Texto principal: claro y legible, pero sin el brillo excesivo del blanco puro.
  let texto = c.texto;
  let motivoTexto = '';
  if (luminancia(texto) < luminancia(fondo)) {
    const [th, ts] = hexAHsl(texto);
    texto = hslAHex([th, Math.min(ts, 0.25), 0.9]);
    motivoTexto = 'Texto oscuro: se aclara.';
  }
  if (contraste(texto, fondo) > CONTRASTE_MAXIMO_TEXTO) {
    let t = 0;
    while (t < 0.5 && contraste(mezclar(texto, fondo, t), fondo) > CONTRASTE_MAXIMO_TEXTO) t += 0.01;
    texto = mezclar(texto, fondo, t);
    motivoTexto ||= 'Suavizado al 87 % (sin halo).';
  }
  texto = anotar('texto', corregirContraste(texto, [fondo, superficie], 4.5) ?? texto, motivoTexto || 'Contraste mínimo 4.5:1.');

  // Acento: los colores muy saturados "queman" sobre fondos oscuros.
  const [ah, as, al] = hexAHsl(c.acento);
  let acento = as > 0.8 ? hslAHex([ah, as * 0.9, al]) : c.acento;
  acento = corregirContraste(acento, [fondo, superficie], 3) ?? acento;
  acento = anotar('acento', acento, as > 0.8 ? '−10 % de saturación.' : 'Aclarado (mín. 3:1).');

  // Texto secundario: legible sobre el fondo y sobre la superficie.
  let secundario = c.secundario;
  if (luminancia(secundario) < luminancia(fondo)) {
    const [sh, ss] = hexAHsl(secundario);
    secundario = hslAHex([sh, Math.min(ss, 0.2), 0.68]);
  }
  secundario = anotar('secundario', corregirContraste(secundario, [fondo, superficie], 4.5) ?? secundario, 'Contraste mínimo 4.5:1.');

  return { colores: { fondo, superficie, texto, acento, secundario }, ajustes };
}

/* =====================================================================
   VARIABLES CSS Y REVISIÓN DE CONTRASTE
   ===================================================================== */

/**
 * Convierte los cinco colores en las variables CSS que usan los estilos
 * (styles.css lee --bg, --surface, --text, --accent, --muted y --on-accent).
 */
export function variablesTema(c: ColoresPaleta): Record<string, string> {
  return {
    '--bg': c.fondo,
    '--surface': c.superficie,
    '--text': c.texto,
    '--accent': c.acento,
    '--muted': c.secundario,
    '--on-accent': tintaSobreAcento(c),
  };
}

/** Color de las letras dentro de los botones de acento: el que más contraste tenga. */
function tintaSobreAcento(c: ColoresPaleta): string {
  const dePaleta = mejorTinta(c.acento, [c.fondo, c.texto]);
  return contraste(dePaleta, c.acento) >= 4.5 ? dePaleta : mejorTinta(c.acento, ['#000000', '#ffffff']);
}

/** Resultado de comparar dos colores de la paleta. */
export interface RevisionContraste {
  id: string;
  descripcion: string;
  frente: string;
  fondo: string;
  roles: RolColor[];
  tipo: TipoContraste;
  relacion: number;
  cumple: boolean;
}

/** Revisa los pares de colores importantes de una paleta según WCAG 2.2 AA. */
export function revisarContraste(c: ColoresPaleta): RevisionContraste[] {
  const tinta = tintaSobreAcento(c);
  const pares: Omit<RevisionContraste, 'relacion' | 'cumple'>[] = [
    { id: 'texto-fondo', descripcion: 'Texto principal sobre fondo', frente: c.texto, fondo: c.fondo, roles: ['texto', 'fondo'], tipo: 'texto' },
    { id: 'texto-superficie', descripcion: 'Texto principal sobre superficie', frente: c.texto, fondo: c.superficie, roles: ['texto', 'superficie'], tipo: 'texto' },
    { id: 'secundario-fondo', descripcion: 'Texto secundario sobre fondo', frente: c.secundario, fondo: c.fondo, roles: ['secundario', 'fondo'], tipo: 'texto' },
    { id: 'secundario-superficie', descripcion: 'Texto secundario sobre superficie', frente: c.secundario, fondo: c.superficie, roles: ['secundario', 'superficie'], tipo: 'texto' },
    { id: 'tinta-acento', descripcion: 'Texto de botón sobre acento', frente: tinta, fondo: c.acento, roles: ['acento'], tipo: 'texto' },
    { id: 'acento-fondo', descripcion: 'Acento sobre fondo', frente: c.acento, fondo: c.fondo, roles: ['acento', 'fondo'], tipo: 'ui' },
    { id: 'acento-superficie', descripcion: 'Acento sobre superficie', frente: c.acento, fondo: c.superficie, roles: ['acento', 'superficie'], tipo: 'ui' },
  ];
  return pares.map(p => {
    const relacion = contraste(p.frente, p.fondo);
    return { ...p, relacion, cumple: cumpleContraste(relacion, p.tipo) };
  });
}

/* =====================================================================
   SERVICIO DE TEMA
   Guarda las paletas, sabe cuál está activa y pinta la página con ella.
   ===================================================================== */
@Injectable({ providedIn: 'root' })
export class TemaService {
  private almacenamiento = inject(AlmacenamientoService);

  /** Todas las paletas guardadas. */
  readonly paletas = signal<Paleta[]>(this.cargar());
  /** Id de la paleta aplicada. */
  readonly idActiva = signal<string>(this.almacenamiento.leer(CLAVE_ACTIVA, ID_PALETA_PREDETERMINADA));
  /** Colores en prueba (botón "Previsualizar"): se ven en toda la página pero no se guardan. */
  readonly prueba = signal<ColoresPaleta | null>(null);
  /**
   * Modo nocturno encendido o apagado. Si nunca se ha elegido,
   * se usa la preferencia del sistema operativo.
   */
  readonly nocturno = signal<boolean>(
    this.almacenamiento.leer(CLAVE_NOCTURNO, typeof matchMedia === 'function' ? !matchMedia('(prefers-color-scheme: light)').matches : true),
  );

  /** La paleta aplicada (objeto completo). */
  readonly activa = computed(() => this.paletas().find(p => p.id === this.idActiva()) ?? this.paletas()[0]);
  /** Lo que se ve en pantalla: la prueba (si hay) o la paleta activa, en versión día o noche. */
  readonly enPantalla = computed(() => this.segunModo(this.prueba() ?? this.activa().colores));

  constructor() {
    if (!this.paletas().some(p => p.id === this.idActiva())) this.idActiva.set(ID_PALETA_PREDETERMINADA);

    // "effect" se vuelve a ejecutar solo cada vez que cambia algo que lee (aquí: la paleta o el modo).
    effect(() => {
      const variables = variablesTema(this.enPantalla());
      const raiz = document.documentElement.style;
      for (const [nombre, valor] of Object.entries(variables)) raiz.setProperty(nombre, valor);
      // En modo noche las fotos bajan un 10 % de brillo para no deslumbrar.
      raiz.setProperty('--img-brightness', this.nocturno() ? '.9' : '1');
      raiz.setProperty('color-scheme', luminancia(variables['--bg']) < 0.4 ? 'dark' : 'light');
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', variables['--bg']);
    });

    effect(() => {
      // Solo se recuerda la paleta guardada (no la prueba), para aplicarla al recargar.
      const variables = variablesTema(this.segunModo(this.activa().colores));
      this.almacenamiento.guardar(CLAVE_VARIABLES, { ...variables, '--img-brightness': this.nocturno() ? '.9' : '1' });
    });
  }

  private cargar(): Paleta[] {
    const guardadas = this.almacenamiento.leer<Paleta[] | null>(CLAVE_PALETAS, null);
    if (!guardadas || !guardadas.length) return PALETAS_INICIALES.map(p => ({ ...p, colores: { ...p.colores } }));
    // La paleta del sistema siempre debe existir.
    return guardadas.some(p => p.id === ID_PALETA_PREDETERMINADA) ? guardadas : [PALETAS_INICIALES[0], ...guardadas];
  }

  private guardarLista(lista: Paleta[]): void {
    this.paletas.set(lista);
    this.almacenamiento.guardar(CLAVE_PALETAS, lista);
  }

  /** Colores tal como se ven en el modo actual (día o noche). */
  segunModo(c: ColoresPaleta): ColoresPaleta {
    return this.nocturno() ? ajustarNocturno(c).colores : versionDia(c);
  }

  alternarNocturno(): void {
    this.nocturno.update(v => !v);
    this.almacenamiento.guardar(CLAVE_NOCTURNO, this.nocturno());
  }

  /** ¿Ya hay otra paleta con ese nombre? */
  nombreUsado(nombre: string, exceptoId?: string | null): boolean {
    const n = nombre.trim().toLowerCase();
    return this.paletas().some(p => p.nombre.toLowerCase() === n && p.id !== exceptoId);
  }

  crear(nombre: string, colores: ColoresPaleta): Paleta {
    const nueva: Paleta = { id: crearId('pal'), nombre: nombre.trim(), colores: { ...colores }, creada: fechaActual(), actualizada: fechaActual() };
    this.guardarLista([nueva, ...this.paletas()]);
    return nueva;
  }

  actualizar(id: string, nombre: string, colores: ColoresPaleta): void {
    this.guardarLista(
      this.paletas().map(p => (p.id === id ? { ...p, nombre: nombre.trim(), colores: { ...colores }, actualizada: fechaActual() } : p)),
    );
  }

  duplicar(id: string): Paleta | null {
    const original = this.paletas().find(p => p.id === id);
    if (!original) return null;
    let nombre = `${original.nombre} (copia)`;
    for (let i = 2; this.nombreUsado(nombre); i++) nombre = `${original.nombre} (copia ${i})`;
    return this.crear(nombre, original.colores);
  }

  aplicar(id: string): void {
    if (!this.paletas().some(p => p.id === id)) return;
    this.prueba.set(null);
    this.idActiva.set(id);
    this.almacenamiento.guardar(CLAVE_ACTIVA, id);
  }

  /** Borra una paleta. Si es la activa, primero aplica la de reemplazo. */
  borrar(id: string, idReemplazo?: string): boolean {
    const paleta = this.paletas().find(p => p.id === id);
    if (!paleta || paleta.bloqueada) return false;
    if (id === this.idActiva()) {
      if (!idReemplazo || idReemplazo === id || !this.paletas().some(p => p.id === idReemplazo)) return false;
      this.aplicar(idReemplazo);
    }
    this.guardarLista(this.paletas().filter(p => p.id !== id));
    return true;
  }
}
