import { Role } from './models';

/**
 * Cuentas de demostración que se crean la primera vez que se abre la app.
 * DEMOSTRACIÓN ACADÉMICA: no reutilices estas contraseñas en ningún servicio real.
 */
export const DEMO_USERS: { name: string; email: string; password: string; role: Role }[] = [
  { name: 'Prof. Demo', email: 'profesor@ujap.demo', password: 'Profesor2026', role: 'professor' },
  { name: 'Estudiante Demo', email: 'estudiante@ujap.demo', password: 'Estudiante2026', role: 'student' },
];
