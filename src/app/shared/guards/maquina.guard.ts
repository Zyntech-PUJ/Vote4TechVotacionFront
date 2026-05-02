import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { MaquinaService } from '../services/maquina.service';

export const maquinaGuard: CanActivateFn = () => {
  const maquina = inject(MaquinaService);
  const router = inject(Router);
  return maquina.isConfigurado() ? true : router.createUrlTree(['/configuracion']);
};
