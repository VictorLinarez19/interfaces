import { Injectable } from '@angular/core';

/** Todas las claves que guarda la app en el navegador empiezan con este prefijo. */
const PREFIJO = 'odc.';

/**
 * Versión de los datos guardados. Si se cambia la forma de los datos (por ejemplo,
 * se renombra un campo), se sube este número y los datos viejos se borran solos.
 * El script de src/index.html también la revisa.
 */
export const VERSION_DATOS = 3;

/**
 * SERVICIO DE ALMACENAMIENTO
 * Guarda y lee datos en el localStorage del navegador (la "memoria" de la página).
 * Todo lo que se guarda (usuarios, sesión, paletas, tipografías) pasa por aquí.
 * Si el navegador no permite guardar, los datos se mantienen mientras la página esté abierta.
 */
@Injectable({ providedIn: 'root' })
export class AlmacenamientoService {
  /** Copia en memoria, por si el navegador bloquea localStorage. */
  private memoria = new Map<string, string>();

  constructor() {
    if (this.leer<number>('version', 0) !== VERSION_DATOS) {
      this.borrarTodo();
      this.guardar('version', VERSION_DATOS);
    }
  }

  /** Lee un dato. Si no existe, devuelve `porDefecto`. */
  leer<T>(clave: string, porDefecto: T): T {
    try {
      const texto = localStorage.getItem(PREFIJO + clave) ?? this.memoria.get(clave);
      return texto == null ? porDefecto : (JSON.parse(texto) as T);
    } catch {
      return porDefecto;
    }
  }

  /** Guarda un dato (se convierte a texto JSON). */
  guardar<T>(clave: string, valor: T): void {
    const texto = JSON.stringify(valor);
    this.memoria.set(clave, texto);
    try {
      localStorage.setItem(PREFIJO + clave, texto);
    } catch {
      /* almacenamiento bloqueado o lleno: queda solo en memoria */
    }
  }

  /** Elimina un dato. */
  borrar(clave: string): void {
    this.memoria.delete(clave);
    try {
      localStorage.removeItem(PREFIJO + clave);
    } catch {
      /* sin acceso al almacenamiento */
    }
  }

  /** Elimina todos los datos de la app (los que empiezan con el prefijo). */
  private borrarTodo(): void {
    this.memoria.clear();
    try {
      Object.keys(localStorage)
        .filter(clave => clave.startsWith(PREFIJO))
        .forEach(clave => localStorage.removeItem(clave));
    } catch {
      /* sin acceso al almacenamiento */
    }
  }
}

/** Crea un identificador único, por ejemplo "pal_lq2x9k3ab". */
export const crearId = (prefijo: string) =>
  `${prefijo}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** Fecha y hora actual en formato texto (ISO). */
export const fechaActual = () => new Date().toISOString();
