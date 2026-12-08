import { Routes } from '@angular/router';
import { guestGuard, roleGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: '',
    title: 'Organización del Computador',
    loadComponent: () => import('./pages/landing/landing').then(m => m.Landing),
  },
  {
    path: 'login',
    title: 'Ingresar · Organización del Computador',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/auth/login').then(m => m.Login),
  },
  {
    path: 'register',
    title: 'Registro · Organización del Computador',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/auth/register').then(m => m.Register),
  },
  {
    path: 'student',
    title: 'Estudiante · Organización del Computador',
    canActivate: [roleGuard('student')],
    loadComponent: () => import('./pages/student/student').then(m => m.Student),
  },
  {
    path: 'professor',
    canActivate: [roleGuard('professor')],
    loadComponent: () => import('./pages/professor/professor-shell').then(m => m.ProfessorShell),
    children: [
      {
        path: '',
        title: 'Profesor · Organización del Computador',
        loadComponent: () => import('./pages/professor/overview/overview').then(m => m.Overview),
      },
      {
        path: 'colors',
        title: 'Colores · Organización del Computador',
        loadComponent: () => import('./pages/professor/colors/colors').then(m => m.Colors),
      },
      {
        path: 'typography',
        title: 'Tipografía · Organización del Computador',
        loadComponent: () => import('./pages/professor/typography/typography').then(m => m.Typography),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
