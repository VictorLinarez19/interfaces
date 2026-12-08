export type Role = 'student' | 'professor';

export interface User {
  id: string;
  name: string;
  email: string;
  /** SHA-256 de la contraseña. Solo demostración: no es un esquema de seguridad real. */
  passwordHash: string;
  role: Role;
  createdAt: string;
}

export interface Session {
  userId: string;
  name: string;
  email: string;
  role: Role;
  startedAt: string;
}

/** Los cinco roles de color personalizables. */
export interface PaletteColors {
  bg: string;
  surface: string;
  text: string;
  accent: string;
  muted: string;
}

export type ColorRole = keyof PaletteColors;

export const COLOR_ROLES: { key: ColorRole; label: string; token: string; hint: string }[] = [
  { key: 'bg', label: 'Fondo principal', token: '--bg', hint: 'Lienzo de todas las vistas' },
  { key: 'surface', label: 'Superficie secundaria', token: '--surface', hint: 'Paneles, campos y bloques' },
  { key: 'text', label: 'Texto principal', token: '--text', hint: 'Títulos y párrafos' },
  { key: 'accent', label: 'Color de acento', token: '--accent', hint: 'Botones, foco y estados' },
  { key: 'muted', label: 'Texto secundario', token: '--muted', hint: 'Etiquetas y metadatos' },
];

export interface Palette {
  id: string;
  name: string;
  colors: PaletteColors;
  createdAt: string;
  updatedAt: string;
  /** Paleta del sistema: no se puede eliminar ni sobrescribir. */
  locked?: boolean;
}

export interface TypographyConfig {
  id: string;
  name: string;
  /** Id de la fuente para títulos y subtítulos (integrada o subida). */
  displayFont: string;
  /** Id de la fuente para párrafos. */
  bodyFont: string;
  sizes: TypeSizes;
  createdAt: string;
  updatedAt: string;
  locked?: boolean;
}

export interface TypeSizes {
  title: number;
  subtitle: number;
  body: number;
}

export interface FontOption {
  id: string;
  /** Nombre visible de la tipografía. */
  name: string;
  /** Valor para font-family (familia registrada con FontFace o integrada). */
  family: string;
  source: 'builtin' | 'upload';
  fileName?: string;
  size?: number;
}

/** Registro de fuente subida, persistido en IndexedDB. */
export interface StoredFont {
  id: string;
  name: string;
  fileName: string;
  size: number;
  data: ArrayBuffer;
  createdAt: string;
}
