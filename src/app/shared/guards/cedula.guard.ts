import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { CiudadanoService } from '../services/ciudadano.service';

export const cedulaGuard: CanActivateFn = () => {
  const ciudadanoService = inject(CiudadanoService);
  const router = inject(Router);

  if (ciudadanoService.ciudadano() !== null) {
    return true;
  }

  return router.createUrlTree(['/']);
};
