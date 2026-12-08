import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Role } from './models';

/** Permite el acceso solo a usuarios con sesión y el rol indicado. */
export const roleGuard = (role: Role): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const session = auth.session();
  if (!session) return router.createUrlTree(['/login'], { queryParams: { as: role } });
  if (session.role !== role) return router.createUrlTree([auth.homeFor(session.role)]);
  return true;
};

/** Evita mostrar login/registro a quien ya tiene sesión. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const session = auth.session();
  return session ? inject(Router).createUrlTree([auth.homeFor(session.role)]) : true;
};
