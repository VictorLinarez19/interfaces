import { Injectable, signal } from '@angular/core';

export type TipoAviso = 'exito' | 'error' | 'info';

/** Lo que dura un aviso de confirmación (deja terminar la animación del check). */
export const DURACION_CONFIRMACION = 2600;

/** Mensaje emergente que aparece unos segundos en el centro de la pantalla. */
export interface Aviso {
  id: number;
  tipo: TipoAviso;
  titulo: string;
  detalle?: string;
}

/**
 * SERVICIO DE AVISOS
 * Cualquier página puede llamar, por ejemplo, `avisos.exito('Guardado')`
 * y el componente <app-avisos> lo muestra en pantalla.
 */
@Injectable({ providedIn: 'root' })
export class AvisosService {
  private contador = 0;
  /** Avisos visibles ahora mismo (máximo 3). */
  readonly lista = signal<Aviso[]>([]);
  /** Para avisar a quien espera (con await) que su aviso ya se cerró. */
  private alCerrar = new Map<number, () => void>();

  /**
   * Muestra un aviso y lo cierra solo después de unos milisegundos.
   * Devuelve una promesa que se cumple cuando el aviso se cierra, por si la página
   * quiere esperar a que termine (ej. `await avisos.exito('Listo')` antes de cambiar de página).
   */
  mostrar(tipo: TipoAviso, titulo: string, detalle?: string, milisegundos = 3200): Promise<void> {
    const id = ++this.contador;
    this.lista.update(avisos => [...avisos.slice(-2), { id, tipo, titulo, detalle }]);
    setTimeout(() => this.cerrar(id), milisegundos);
    return new Promise(resolver => this.alCerrar.set(id, resolver));
  }

  exito(titulo: string, detalle?: string, milisegundos?: number) { return this.mostrar('exito', titulo, detalle, milisegundos); }
  error(titulo: string, detalle?: string) { return this.mostrar('error', titulo, detalle, 4200); }
  info(titulo: string, detalle?: string) { return this.mostrar('info', titulo, detalle); }

  cerrar(id: number): void {
    this.lista.update(avisos => avisos.filter(a => a.id !== id));
    this.alCerrar.get(id)?.();
    this.alCerrar.delete(id);
  }
}
