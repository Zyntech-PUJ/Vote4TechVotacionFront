import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CiudadanoService } from '../../shared/services/ciudadano.service';
import { MaquinaService } from '../../shared/services/maquina.service';

@Component({
  selector: 'app-identificacion',
  imports: [FormsModule],
  templateUrl: './identificacion.component.html',
  styleUrl: './identificacion.component.scss',
})
export class IdentificacionComponent {
  cedula = '';
  loading = signal(false);
  error = signal('');

  readonly configuracionLabel = computed(() => {
    const tipo = this.maquinaService.tipo();
    if (tipo === 'URNA') return 'Máquina URNA';
    if (tipo === 'DOMICILIO') return 'Máquina domiciliaria';
    return 'Sin configurar';
  });

  readonly configuracionClase = computed(() => {
    const tipo = this.maquinaService.tipo();
    if (tipo === 'URNA') return 'badge badge--urna';
    if (tipo === 'DOMICILIO') return 'badge badge--domicilio';
    return 'badge badge--none';
  });

  constructor(
    private ciudadanoService: CiudadanoService,
    private maquinaService: MaquinaService,
    private router: Router
  ) {}

  irAConfiguracion(): void {
    this.router.navigate(['/configuracion']);
  }

  buscar(): void {
    const cedulaTrimmed = this.cedula.trim();
    if (!cedulaTrimmed) {
      this.error.set('Ingrese su número de cédula.');
      return;
    }

    if (!this.maquinaService.isConfigurado()) {
      this.error.set(
        'Esta máquina no está configurada. Un registrador debe iniciar sesión y configurarla antes de recibir votos.'
      );
      return;
    }

    this.loading.set(true);
    this.error.set('');

    this.ciudadanoService.findByCedula(cedulaTrimmed).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/eleccion']);
      },
      error: (err) => {
        this.loading.set(false);
        if (err.status === 404) {
          this.error.set('Cédula no encontrada en el censo electoral.');
        } else {
          this.error.set('Error al conectar con el servidor. Intente de nuevo.');
        }
      },
    });
  }
}
