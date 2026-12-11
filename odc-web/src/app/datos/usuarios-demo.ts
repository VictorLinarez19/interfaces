import { Rol } from './modelos';

/**
 * Cuentas de prueba que se crean solas la primera vez que se abre la página.
 * DEMOSTRACIÓN ACADÉMICA: no uses estas contraseñas en ningún servicio real.
 */
export const USUARIOS_DEMO: { nombre: string; correo: string; clave: string; rol: Rol }[] = [
  { nombre: 'Prof. Demo', correo: 'profesor@ujap.demo', clave: 'Profesor2026', rol: 'profesor' },
  { nombre: 'Estudiante Demo', correo: 'estudiante@ujap.demo', clave: 'Estudiante2026', rol: 'estudiante' },
];
