/* =====================================================================
   RUTAS DE LA APLICACIÓN
   Relaciona cada dirección (URL) con la página que se muestra.
   · loadComponent: la página se descarga solo cuando se visita (carga más rápido).
   · canActivate: guardias que revisan si la persona puede entrar (ver servicios/guardias.ts).
   · title: texto que aparece en la pestaña del navegador.
   ===================================================================== */
import { Routes } from '@angular/router';
import { soloInvitados, soloRol } from './servicios/guardias';

const MATERIA = 'Organización del Computador';

export const rutas: Routes = [
  {
    path: '',
    title: MATERIA,
    loadComponent: () => import('./paginas/inicio/inicio').then(m => m.Inicio),
  },
  {
    path: 'ingresar',
    title: `Ingresar · ${MATERIA}`,
    canActivate: [soloInvitados],
    loadComponent: () => import('./paginas/acceso/ingresar').then(m => m.Ingresar),
  },
  {
    path: 'registro',
    title: `Registro · ${MATERIA}`,
    canActivate: [soloInvitados],
    loadComponent: () => import('./paginas/acceso/registro').then(m => m.Registro),
  },
  {
    path: 'estudiante',
    title: `Estudiante · ${MATERIA}`,
    canActivate: [soloRol('estudiante')],
    loadComponent: () => import('./paginas/estudiante/estudiante').then(m => m.Estudiante),
  },
  {
    // El profesor tiene un "marco" (barra superior con el menú de configuración)
    // y dentro se cargan sus páginas hijas.
    path: 'profesor',
    canActivate: [soloRol('profesor')],
    loadComponent: () => import('./paginas/profesor/marco-profesor').then(m => m.MarcoProfesor),
    children: [
      {
        path: '',
        title: `Profesor · ${MATERIA}`,
        loadComponent: () => import('./paginas/profesor/panel').then(m => m.Panel),
      },
      {
        path: 'colores',
        title: `Colores · ${MATERIA}`,
        loadComponent: () => import('./paginas/profesor/colores/colores').then(m => m.Colores),
      },
      {
        path: 'tipografia',
        title: `Tipografía · ${MATERIA}`,
        loadComponent: () => import('./paginas/profesor/tipografia/tipografia').then(m => m.Tipografia),
      },
    ],
  },
  // Cualquier otra dirección vuelve al inicio.
  { path: '**', redirectTo: '' },
];
