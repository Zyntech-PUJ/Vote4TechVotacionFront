import { Routes } from '@angular/router';
import { cedulaGuard } from './shared/guards/cedula.guard';
import { authGuard } from './shared/guards/auth.guard';
import { maquinaGuard } from './shared/guards/maquina.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'configuracion',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/configuracion/configuracion.component').then(
        (m) => m.ConfiguracionComponent
      ),
  },
  {
    path: '',
    loadComponent: () =>
      import('./features/identificacion/identificacion.component').then(
        (m) => m.IdentificacionComponent
      ),
  },
  {
    path: 'eleccion',
    canActivate: [maquinaGuard, cedulaGuard],
    loadComponent: () =>
      import('./features/eleccion/eleccion.component').then((m) => m.EleccionComponent),
  },
  {
    path: 'votacion/:id',
    canActivate: [maquinaGuard, cedulaGuard],
    loadComponent: () =>
      import('./features/votacion/votacion.component').then((m) => m.VotacionComponent),
  },
  {
    path: 'confirmacion',
    canActivate: [maquinaGuard, cedulaGuard],
    loadComponent: () =>
      import('./features/confirmacion/confirmacion.component').then(
        (m) => m.ConfirmacionComponent
      ),
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
