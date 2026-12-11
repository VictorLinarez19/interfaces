import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { ConfigTipografia, FuenteGuardada, OpcionFuente, TamanosTexto } from '../datos/modelos';
import { AlmacenamientoService, crearId, fechaActual } from './almacenamiento.service';
import { FuentesDbService } from './fuentes-db.service';

const CLAVE_CONFIGS = 'tipografias';
const CLAVE_ACTIVA = 'tipografia.activa';
/** Variables ya calculadas. Las lee el script de src/index.html antes de que cargue Angular. */
const CLAVE_VARIABLES = 'tipografia.variables';

export const ID_TIPOGRAFIA_PREDETERMINADA = 'typ_predeterminada';

/** Mínimo y máximo permitido para cada tamaño (en px). */
export const LIMITES_TAMANO: Record<keyof TamanosTexto, { min: number; max: number; etiqueta: string }> = {
  titulo: { min: 28, max: 96, etiqueta: 'Título' },
  subtitulo: { min: 16, max: 56, etiqueta: 'Subtítulo' },
  parrafo: { min: 12, max: 22, etiqueta: 'Párrafo' },
};

/** Tamaño máximo de un archivo .ttf: 6 MB. */
export const MAXIMO_BYTES_FUENTE = 6 * 1024 * 1024;

/** Fuentes que vienen incluidas en la aplicación. */
export const FUENTES_INCLUIDAS: OpcionFuente[] = [
  { id: 'space-grotesk', nombre: 'Space Grotesk', familia: "'Space Grotesk Variable', 'Space Grotesk'", origen: 'incluida' },
  { id: 'inter', nombre: 'Inter', familia: "'Inter Variable', 'Inter'", origen: 'incluida' },
  { id: 'arial', nombre: 'Arial', familia: 'Arial, Helvetica', origen: 'incluida' },
  { id: 'times', nombre: 'Times New Roman', familia: "'Times New Roman', Times, serif", origen: 'incluida' },
];

/** Si una fuente falla, el navegador usa la del sistema. */
const FUENTE_RESPALDO = "system-ui, -apple-system, 'Segoe UI', sans-serif";

/** Configuraciones que trae la aplicación la primera vez. */
const CONFIGS_INICIALES: ConfigTipografia[] = [
  {
    id: ID_TIPOGRAFIA_PREDETERMINADA, nombre: 'Predeterminada', fuenteTitulos: 'space-grotesk', fuenteParrafos: 'inter',
    tamanos: { titulo: 56, subtitulo: 26, parrafo: 16 },
    creada: '2026-01-15T12:00:00.000Z', actualizada: '2026-01-15T12:00:00.000Z', bloqueada: true,
  },
  {
    id: 'typ_clasica', nombre: 'Clásica', fuenteTitulos: 'times', fuenteParrafos: 'arial',
    tamanos: { titulo: 52, subtitulo: 26, parrafo: 16 },
    creada: '2026-01-15T12:05:00.000Z', actualizada: '2026-01-15T12:05:00.000Z',
  },
  {
    id: 'typ_editorial', nombre: 'Editorial Grande', fuenteTitulos: 'space-grotesk', fuenteParrafos: 'space-grotesk',
    tamanos: { titulo: 72, subtitulo: 32, parrafo: 17 },
    creada: '2026-01-15T12:10:00.000Z', actualizada: '2026-01-15T12:10:00.000Z',
  },
];

/** Lo que se edita en el formulario (una configuración sin nombre ni fechas). */
export interface BorradorTipografia {
  fuenteTitulos: string;
  fuenteParrafos: string;
  tamanos: TamanosTexto;
}

/** Revisa los tamaños y devuelve un mensaje de error por cada campo que esté mal. */
export function validarTamanos(t: TamanosTexto): Partial<Record<keyof TamanosTexto, string>> {
  const errores: Partial<Record<keyof TamanosTexto, string>> = {};
  for (const campo of Object.keys(LIMITES_TAMANO) as (keyof TamanosTexto)[]) {
    const { min, max } = LIMITES_TAMANO[campo];
    const valor = t[campo];
    if (valor == null || Number.isNaN(valor)) errores[campo] = 'Escribe un número.';
    else if (!Number.isInteger(valor)) errores[campo] = 'Usa números enteros.';
    else if (valor < min || valor > max) errores[campo] = `Debe estar entre ${min} y ${max} px.`;
  }
  if (!errores.subtitulo && !errores.titulo && t.subtitulo >= t.titulo) errores.subtitulo = 'Debe ser menor que el título.';
  if (!errores.parrafo && !errores.subtitulo && t.parrafo >= t.subtitulo) errores.parrafo = 'Debe ser menor que el subtítulo.';
  return errores;
}

/**
 * SERVICIO DE TIPOGRAFÍA
 * Guarda las configuraciones de letra, sabe cuál está activa,
 * la aplica a toda la página y maneja las fuentes .ttf subidas.
 */
@Injectable({ providedIn: 'root' })
export class TipografiaService {
  private almacenamiento = inject(AlmacenamientoService);
  private baseFuentes = inject(FuentesDbService);
  /** Fuentes subidas que ya se cargaron en el navegador (id → nombre de familia CSS). */
  private registradas = new Map<string, string>();

  readonly configs = signal<ConfigTipografia[]>(this.cargar());
  readonly idActiva = signal<string>(this.almacenamiento.leer(CLAVE_ACTIVA, ID_TIPOGRAFIA_PREDETERMINADA));
  /** Fuentes .ttf que subió el profesor. */
  readonly subidas = signal<OpcionFuente[]>([]);
  /** Todas las fuentes que se pueden elegir: incluidas + subidas. */
  readonly fuentes = computed<OpcionFuente[]>(() => [...FUENTES_INCLUIDAS, ...this.subidas()]);
  /** false si el navegador no permite guardar las fuentes (entonces solo duran esta sesión). */
  readonly guardadoDisponible = signal<boolean>(true);

  readonly activa = computed(() => this.configs().find(c => c.id === this.idActiva()) ?? this.configs()[0]);

  constructor() {
    if (!this.configs().some(c => c.id === this.idActiva())) this.idActiva.set(ID_TIPOGRAFIA_PREDETERMINADA);
    this.cargarSubidas();

    // Cada vez que cambia la configuración activa, se aplican sus variables CSS a toda la página.
    effect(() => {
      const variables = this.variables(this.activa());
      const raiz = document.documentElement.style;
      for (const [nombre, valor] of Object.entries(variables)) raiz.setProperty(nombre, valor);
      this.almacenamiento.guardar(CLAVE_VARIABLES, variables);
    });
  }

  /* ------------------------------------------------------------ fuentes */

  /** Al abrir la página, carga las fuentes que estaban guardadas en IndexedDB. */
  private async cargarSubidas(): Promise<void> {
    this.guardadoDisponible.set(await this.baseFuentes.disponible());
    const guardadas = await this.baseFuentes.todas();
    for (const fuente of guardadas) {
      try {
        await this.registrar(fuente);
      } catch {
        /* archivo dañado: se ignora */
      }
    }
    this.subidas.set(guardadas.filter(f => this.registradas.has(f.id)).map(aOpcion).sort(porNombre));
  }

  /** Le enseña la fuente al navegador (FontFace) para poder usarla en CSS. */
  private async registrar(fuente: Pick<FuenteGuardada, 'id' | 'datos'>): Promise<string> {
    const existente = this.registradas.get(fuente.id);
    if (existente) return existente;
    const familia = nombreFamilia(fuente.id);
    const cara = new FontFace(familia, fuente.datos.slice(0));
    await cara.load(); // falla si el archivo no es una fuente válida
    document.fonts.add(cara);
    this.registradas.set(fuente.id, familia);
    return familia;
  }

  fuentePorId(id: string): OpcionFuente {
    return this.fuentes().find(f => f.id === id) ?? FUENTES_INCLUIDAS[0];
  }

  /** Valor listo para font-family (la fuente elegida + la de respaldo). */
  familiaCss(id: string): string {
    return `${this.fuentePorId(id).familia}, ${FUENTE_RESPALDO}`;
  }

  /** Revisa un archivo .ttf, lo carga en el navegador y lo guarda en IndexedDB. */
  async subir(archivo: File): Promise<OpcionFuente> {
    if (!/\.ttf$/i.test(archivo.name)) throw new Error('Solo se aceptan archivos con extensión .ttf.');
    if (archivo.size > MAXIMO_BYTES_FUENTE) throw new Error('El archivo supera el límite de 6 MB.');
    const datos = await archivo.arrayBuffer();
    const id = crearId('fnt');
    try {
      await this.registrar({ id, datos });
    } catch {
      throw new Error('El archivo no es una fuente TrueType válida.');
    }
    const fuente: FuenteGuardada = {
      id, nombre: nombreLegible(archivo.name), archivo: archivo.name, tamano: archivo.size, datos, creada: fechaActual(),
    };
    try {
      await this.baseFuentes.guardar(fuente);
    } catch {
      this.guardadoDisponible.set(false);
    }
    const opcion = aOpcion(fuente);
    this.subidas.update(lista => [...lista, opcion].sort(porNombre));
    return opcion;
  }

  /** Configuraciones guardadas que usan esa fuente. */
  configsQueUsan(idFuente: string): ConfigTipografia[] {
    return this.configs().filter(c => c.fuenteTitulos === idFuente || c.fuenteParrafos === idFuente);
  }

  /** Borra una fuente subida (solo si ninguna configuración la usa). */
  async borrarFuente(id: string): Promise<boolean> {
    if (this.configsQueUsan(id).length) return false;
    await this.baseFuentes.borrar(id);
    this.subidas.update(lista => lista.filter(f => f.id !== id));
    return true;
  }

  /* ------------------------------------------------------------ configuraciones */

  /** Variables CSS que usan los estilos (styles.css lee --font-display, --fs-title, etc.). */
  variables(c: BorradorTipografia): Record<string, string> {
    return {
      '--font-display': this.familiaCss(c.fuenteTitulos),
      '--font-body': this.familiaCss(c.fuenteParrafos),
      '--fs-title': c.tamanos.titulo + 'px',
      '--fs-subtitle': c.tamanos.subtitulo + 'px',
      '--fs-body': c.tamanos.parrafo + 'px',
    };
  }

  private cargar(): ConfigTipografia[] {
    const guardadas = this.almacenamiento.leer<ConfigTipografia[] | null>(CLAVE_CONFIGS, null);
    if (!guardadas || !guardadas.length) return CONFIGS_INICIALES.map(c => ({ ...c, tamanos: { ...c.tamanos } }));
    return guardadas.some(c => c.id === ID_TIPOGRAFIA_PREDETERMINADA) ? guardadas : [CONFIGS_INICIALES[0], ...guardadas];
  }

  private guardarLista(lista: ConfigTipografia[]): void {
    this.configs.set(lista);
    this.almacenamiento.guardar(CLAVE_CONFIGS, lista);
  }

  nombreUsado(nombre: string, exceptoId?: string | null): boolean {
    const n = nombre.trim().toLowerCase();
    return this.configs().some(c => c.nombre.toLowerCase() === n && c.id !== exceptoId);
  }

  crear(nombre: string, b: BorradorTipografia): ConfigTipografia {
    const nueva: ConfigTipografia = {
      id: crearId('typ'), nombre: nombre.trim(), fuenteTitulos: b.fuenteTitulos, fuenteParrafos: b.fuenteParrafos,
      tamanos: { ...b.tamanos }, creada: fechaActual(), actualizada: fechaActual(),
    };
    this.guardarLista([nueva, ...this.configs()]);
    return nueva;
  }

  actualizar(id: string, nombre: string, b: BorradorTipografia): void {
    this.guardarLista(
      this.configs().map(c =>
        c.id === id
          ? { ...c, nombre: nombre.trim(), fuenteTitulos: b.fuenteTitulos, fuenteParrafos: b.fuenteParrafos, tamanos: { ...b.tamanos }, actualizada: fechaActual() }
          : c,
      ),
    );
  }

  aplicar(id: string): void {
    if (!this.configs().some(c => c.id === id)) return;
    this.idActiva.set(id);
    this.almacenamiento.guardar(CLAVE_ACTIVA, id);
  }

  /** Borra una configuración. Si es la activa, primero aplica la de reemplazo. */
  borrar(id: string, idReemplazo?: string): boolean {
    const config = this.configs().find(c => c.id === id);
    if (!config || config.bloqueada) return false;
    if (id === this.idActiva()) {
      if (!idReemplazo || idReemplazo === id || !this.configs().some(c => c.id === idReemplazo)) return false;
      this.aplicar(idReemplazo);
    }
    this.guardarLista(this.configs().filter(c => c.id !== id));
    return true;
  }
}

/* ------------------------------------------------------------ funciones de ayuda */

const nombreFamilia = (id: string) => `odc-${id}`;

const porNombre = (a: OpcionFuente, b: OpcionFuente) => a.nombre.localeCompare(b.nombre);

function aOpcion(f: FuenteGuardada): OpcionFuente {
  return { id: f.id, nombre: f.nombre, familia: `'${nombreFamilia(f.id)}'`, origen: 'subida', archivo: f.archivo, tamano: f.tamano };
}

/** "MiFuente-Bold.ttf" → "Mi Fuente Bold" */
function nombreLegible(archivo: string): string {
  return archivo
    .replace(/\.ttf$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
}
