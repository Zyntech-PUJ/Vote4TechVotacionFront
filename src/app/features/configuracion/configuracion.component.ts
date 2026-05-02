import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../shared/services/auth.service';
import { MaquinaService, TipoMaquina } from '../../shared/services/maquina.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-configuracion',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './configuracion.component.html',
  styleUrls: ['./configuracion.component.scss'],
})
export class ConfiguracionComponent {
  registradorNombre = this.authService.registradorNombre;

  constructor(
    private authService: AuthService,
    private maquinaService: MaquinaService,
    private router: Router
  ) {}

  seleccionar(tipo: TipoMaquina): void {
    this.maquinaService.configurar(tipo);
    // Cerrar sesión del registrador: el botón "Atrás" del navegador
    // disparará authGuard → redirigirá a /login
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
