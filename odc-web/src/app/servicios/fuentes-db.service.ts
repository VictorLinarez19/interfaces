import { Injectable } from '@angular/core';
import { FuenteGuardada } from '../datos/modelos';

const NOMBRE_BD = 'odc-fuentes';
const TABLA = 'fuentes';

/**
 * BASE DE DATOS DE FUENTES (IndexedDB)
 * Los archivos .ttf pesan cientos de KB, demasiado para localStorage.
 * Por eso se guardan en IndexedDB, otra base de datos que trae el navegador.
 */
@Injectable({ providedIn: 'root' })
export class FuentesDbService {
  private conexion: Promise<IDBDatabase | null> | null = null;

  /** Abre la base de datos (solo la primera vez) y la crea si no existe. */
  private abrir(): Promise<IDBDatabase | null> {
    this.conexion ??= new Promise(resolver => {
      if (!('indexedDB' in globalThis)) return resolver(null);
      const peticion = indexedDB.open(NOMBRE_BD, 1);
      peticion.onupgradeneeded = () => peticion.result.createObjectStore(TABLA, { keyPath: 'id' });
      peticion.onsuccess = () => resolver(peticion.result);
      peticion.onerror = () => resolver(null);
    });
    return this.conexion;
  }

  /** Ejecuta una operación sobre la tabla y devuelve su resultado. */
  private async ejecutar<T>(modo: IDBTransactionMode, operacion: (tabla: IDBObjectStore) => IDBRequest): Promise<T | null> {
    const bd = await this.abrir();
    if (!bd) return null;
    return new Promise((resolver, rechazar) => {
      const peticion = operacion(bd.transaction(TABLA, modo).objectStore(TABLA));
      peticion.onsuccess = () => resolver(peticion.result as T);
      peticion.onerror = () => rechazar(peticion.error);
    });
  }

  async disponible(): Promise<boolean> {
    return !!(await this.abrir());
  }

  async todas(): Promise<FuenteGuardada[]> {
    return (await this.ejecutar<FuenteGuardada[]>('readonly', t => t.getAll())) ?? [];
  }

  async guardar(fuente: FuenteGuardada): Promise<void> {
    await this.ejecutar('readwrite', t => t.put(fuente));
  }

  async borrar(id: string): Promise<void> {
    await this.ejecutar('readwrite', t => t.delete(id));
  }
}
