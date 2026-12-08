import { Injectable } from '@angular/core';
import { StoredFont } from './models';

const DB_NAME = 'odc-fonts';
const STORE = 'fonts';

/**
 * Almacén de archivos .ttf en IndexedDB. Las fuentes son binarios de
 * cientos de KB: demasiado para localStorage, por eso viven aquí.
 */
@Injectable({ providedIn: 'root' })
export class FontStoreService {
  private dbPromise: Promise<IDBDatabase | null> | null = null;

  private open(): Promise<IDBDatabase | null> {
    this.dbPromise ??= new Promise(resolve => {
      if (!('indexedDB' in globalThis)) return resolve(null);
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
    return this.dbPromise;
  }

  private async run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T | null> {
    const db = await this.open();
    if (!db) return null;
    return new Promise((resolve, reject) => {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result as T);
      req.onerror = () => reject(req.error);
    });
  }

  async available(): Promise<boolean> {
    return !!(await this.open());
  }

  async all(): Promise<StoredFont[]> {
    return (await this.run<StoredFont[]>('readonly', s => s.getAll())) ?? [];
  }

  async put(font: StoredFont): Promise<void> {
    await this.run('readwrite', s => s.put(font));
  }

  async delete(id: string): Promise<void> {
    await this.run('readwrite', s => s.delete(id));
  }
}
