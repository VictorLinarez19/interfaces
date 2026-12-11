/* =====================================================================
   GUARDIAS DE RUTA
   Son funciones que el enrutador ejecuta ANTES de abrir una página.
   Deciden si la persona puede entrar o si hay que mandarla a otra página.
   ===================================================================== */
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Rol } from '../datos/modelos';
import { SesionService } from './sesion.service';

/** Solo deja pasar a quien tiene sesión abierta con el rol indicado. */
export const soloRol = (rol: Rol): CanActivateFn => () => {
  const sesiones = inject(SesionService);
  const router = inject(Router);
  const sesion = sesiones.sesion();
  // Sin sesión: a la pantalla de ingreso, con el tipo de usuario ya marcado.
  if (!sesion) return router.createUrlTree(['/ingresar'], { queryParams: { como: rol } });
  // Con sesión, pero de otro rol: a su propia página.
  if (sesion.rol !== rol) return router.createUrlTree([sesiones.inicioSegunRol(sesion.rol)]);
  return true;
};

/** Ingresar y Registro solo se muestran a quien NO tiene sesión abierta. */
export const soloInvitados: CanActivateFn = () => {
  const sesiones = inject(SesionService);
  const sesion = sesiones.sesion();
  return sesion ? inject(Router).createUrlTree([sesiones.inicioSegunRol(sesion.rol)]) : true;
};
