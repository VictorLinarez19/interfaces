/* =====================================================================
   MODELOS DE DATOS
   Aquí se describe la "forma" de cada dato que usa la aplicación
   (qué campos tiene un usuario, una paleta, etc.). No hay lógica:
   solo definiciones de tipos que TypeScript usa para avisar de errores.
   ===================================================================== */

/** Tipos de usuario que existen en la plataforma. */
export type Rol = 'estudiante' | 'profesor';

/** Usuario registrado (se guarda en el navegador, no hay servidor). */
export interface Usuario {
  id: string;
  nombre: string;
  correo: string;
  /** Contraseña convertida en un código (hash). Es solo para la demostración, no es seguridad real. */
  claveHash: string;
  rol: Rol;
  creado: string;
}

/** Datos de la persona que tiene la sesión abierta. */
export interface Sesion {
  idUsuario: string;
  nombre: string;
  correo: string;
  rol: Rol;
  inicio: string;
}

/* ------------------------------------------------------------ colores */

/** Los cinco colores que el profesor puede personalizar. */
export interface ColoresPaleta {
  fondo: string;
  superficie: string;
  texto: string;
  acento: string;
  secundario: string;
}

/** Nombre de cada uno de los cinco colores ('fondo', 'superficie', ...). */
export type RolColor = keyof ColoresPaleta;

/** Lista de los cinco colores con su nombre visible, para dibujar el formulario. */
export const ROLES_COLOR: { clave: RolColor; etiqueta: string }[] = [
  { clave: 'fondo', etiqueta: 'Fondo principal' },
  { clave: 'superficie', etiqueta: 'Superficie secundaria' },
  { clave: 'texto', etiqueta: 'Texto principal' },
  { clave: 'acento', etiqueta: 'Color de acento' },
  { clave: 'secundario', etiqueta: 'Texto secundario' },
];

/** Paleta de colores guardada. */
export interface Paleta {
  id: string;
  nombre: string;
  colores: ColoresPaleta;
  creada: string;
  actualizada: string;
  /** Paleta del sistema: no se puede borrar ni editar. */
  bloqueada?: boolean;
}

/* ------------------------------------------------------------ tipografía */

/** Tamaños de letra en píxeles. */
export interface TamanosTexto {
  titulo: number;
  subtitulo: number;
  parrafo: number;
}

/** Configuración tipográfica guardada (qué letra y qué tamaños usar). */
export interface ConfigTipografia {
  id: string;
  nombre: string;
  /** Fuente para títulos y subtítulos. */
  fuenteTitulos: string;
  /** Fuente para los párrafos. */
  fuenteParrafos: string;
  tamanos: TamanosTexto;
  creada: string;
  actualizada: string;
  bloqueada?: boolean;
}

/** Fuente que se puede elegir en los selectores (incluida en la app o subida por el profesor). */
export interface OpcionFuente {
  id: string;
  /** Nombre que ve el usuario. */
  nombre: string;
  /** Valor que se escribe en la propiedad CSS font-family. */
  familia: string;
  origen: 'incluida' | 'subida';
  archivo?: string;
  tamano?: number;
}

/** Archivo .ttf subido por el profesor (se guarda en IndexedDB). */
export interface FuenteGuardada {
  id: string;
  nombre: string;
  archivo: string;
  tamano: number;
  datos: ArrayBuffer;
  creada: string;
}
