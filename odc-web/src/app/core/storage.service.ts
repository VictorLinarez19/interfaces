import { Injectable } from '@angular/core';

/**
 * Envoltorio seguro sobre localStorage. Toda la persistencia de la demo
 * (usuarios, sesión, paletas y configuraciones tipográficas) pasa por aquí.
 * Si el navegador bloquea el almacenamiento, la app sigue funcionando en memoria.
 */
@Injectable({ providedIn: 'root' })
export class StorageService {
  static readonly PREFIX = 'odc.';
  /** Versión de los datos de configuración. Al cambiarla se restablecen paletas y tipografías. */
  static readonly DATA_VERSION = 2;
  private memory = new Map<string, string>();

  constructor() {
    if (this.read<number>('version', 0) !== StorageService.DATA_VERSION) {
      for (const k of ['palettes', 'palette.active', 'typography', 'typography.active', 'theme.vars', 'type.vars']) this.remove(k);
      this.write('version', StorageService.DATA_VERSION);
    }
  }

  read<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(StorageService.PREFIX + key) ?? this.memory.get(key);
      return raw == null ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
  }

  write<T>(key: string, value: T): void {
    const raw = JSON.stringify(value);
    this.memory.set(key, raw);
    try {
      localStorage.setItem(StorageService.PREFIX + key, raw);
    } catch {
      /* almacenamiento bloqueado o lleno: se conserva en memoria */
    }
  }

  remove(key: string): void {
    this.memory.delete(key);
    try {
      localStorage.removeItem(StorageService.PREFIX + key);
    } catch {
      /* sin acceso */
    }
  }
}

export const uid = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const nowIso = () => new Date().toISOString();
