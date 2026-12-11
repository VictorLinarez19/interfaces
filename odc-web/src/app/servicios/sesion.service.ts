import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Rol, Sesion, Usuario } from '../datos/modelos';
import { USUARIOS_DEMO } from '../datos/usuarios-demo';
import { AlmacenamientoService, crearId, fechaActual } from './almacenamiento.service';

const CLAVE_USUARIOS = 'usuarios';
const CLAVE_SESION = 'sesion';

/** Motivos por los que puede fallar el ingreso o el registro. */
export type ErrorAcceso = 'no-existe' | 'clave-incorrecta' | 'rol-incorrecto' | 'correo-usado';

/** Resultado de ingresar o registrarse: o salió bien, o trae el motivo del error. */
export type ResultadoAcceso = { ok: true } | { ok: false; error: ErrorAcceso };

/**
 * SERVICIO DE SESIÓN (registro, ingreso y salida)
 * Es una simulación para la demostración: los usuarios se guardan en el navegador
 * y la contraseña se guarda convertida en un código (hash SHA-256).
 * NO es un sistema seguro real, porque no hay un servidor que lo valide.
 */
@Injectable({ providedIn: 'root' })
export class SesionService {
  private almacenamiento = inject(AlmacenamientoService);
  private router = inject(Router);

  /**
   * Sesión actual (o `null` si nadie ha ingresado).
   * Es una "señal": cuando cambia, todas las pantallas que la usan se actualizan solas.
   */
  private bienvenidaPendiente = false;
  readonly sesion = signal<Sesion | null>(this.almacenamiento.leer<Sesion | null>(CLAVE_SESION, null));

  /** Promesa que termina cuando ya se crearon las cuentas de prueba. */
  private listo: Promise<void> = this.crearCuentasDemo();

  private get usuarios(): Usuario[] {
    return this.almacenamiento.leer<Usuario[]>(CLAVE_USUARIOS, []);
  }

  /** Crea las cuentas de prueba si todavía no existen. */
  private async crearCuentasDemo(): Promise<void> {
    const usuarios = this.usuarios;
    let cambio = false;
    for (const demo of USUARIOS_DEMO) {
      if (!usuarios.some(u => u.correo === demo.correo)) {
        usuarios.push({
          id: crearId('usr'),
          nombre: demo.nombre,
          correo: demo.correo,
          rol: demo.rol,
          claveHash: await convertirClave(demo.clave),
          creado: fechaActual(),
        });
        cambio = true;
      }
    }
    if (cambio) this.almacenamiento.guardar(CLAVE_USUARIOS, usuarios);
  }

  /** Revisa correo (o nombre), contraseña y tipo de usuario. Si todo coincide, abre la sesión. */
  async ingresar(identificador: string, clave: string, rol: Rol): Promise<ResultadoAcceso> {
    await this.listo;
    const buscado = identificador.trim().toLowerCase();
    const usuario = this.usuarios.find(u => u.correo === buscado || u.nombre.toLowerCase() === buscado);
    if (!usuario) return { ok: false, error: 'no-existe' };
    if (usuario.claveHash !== (await convertirClave(clave))) return { ok: false, error: 'clave-incorrecta' };
    if (usuario.rol !== rol) return { ok: false, error: 'rol-incorrecto' };
    this.abrirSesion(usuario);
    this.bienvenidaPendiente = true;
    return { ok: true };
  }

  /**
   * ¿Acaba de ingresar? Devuelve true una sola vez justo después de ingresar,
   * para que el panel muestre la confirmación (y no cada vez que se recarga).
   */
  tomarBienvenida(): boolean {
    const pendiente = this.bienvenidaPendiente;
    this.bienvenidaPendiente = false;
    return pendiente;
  }

  /** Crea una cuenta nueva (si el correo no está usado). */
  async registrar(datos: { nombre: string; correo: string; clave: string; rol: Rol }): Promise<ResultadoAcceso> {
    await this.listo;
    const correo = datos.correo.trim().toLowerCase();
    const usuarios = this.usuarios;
    if (usuarios.some(u => u.correo === correo)) return { ok: false, error: 'correo-usado' };
    const nuevo: Usuario = {
      id: crearId('usr'),
      nombre: datos.nombre.trim(),
      correo,
      rol: datos.rol,
      claveHash: await convertirClave(datos.clave),
      creado: fechaActual(),
    };
    this.almacenamiento.guardar(CLAVE_USUARIOS, [...usuarios, nuevo]);
    return { ok: true };
  }

  /** Cierra la sesión y vuelve a la pantalla de ingreso. */
  cerrarSesion(): void {
    this.almacenamiento.borrar(CLAVE_SESION);
    this.sesion.set(null);
    this.router.navigateByUrl('/ingresar');
  }

  /** Página principal de cada tipo de usuario. */
  inicioSegunRol(rol: Rol): string {
    return rol === 'profesor' ? '/profesor' : '/estudiante';
  }

  private abrirSesion(usuario: Usuario): void {
    const sesion: Sesion = {
      idUsuario: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol, inicio: fechaActual(),
    };
    this.almacenamiento.guardar(CLAVE_SESION, sesion);
    this.sesion.set(sesion);
  }
}

/** Convierte la contraseña en un código (hash) para no guardarla tal cual. */
async function convertirClave(texto: string): Promise<string> {
  const datos = new TextEncoder().encode('odc06304:' + texto);
  if (globalThis.crypto?.subtle) {
    const resultado = await crypto.subtle.digest('SHA-256', datos);
    return Array.from(new Uint8Array(resultado), b => b.toString(16).padStart(2, '0')).join('');
  }
  // Si el navegador no ofrece crypto.subtle (página sin https), se usa un hash sencillo.
  let h = 0x811c9dc5;
  for (const b of datos) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return 'fnv' + h.toString(16);
}
