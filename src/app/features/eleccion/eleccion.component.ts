import { Component, OnInit, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { CiudadanoService } from '../../shared/services/ciudadano.service';
import { EleccionService } from '../../shared/services/eleccion.service';
import { VotoService } from '../../shared/services/voto.service';
import { Eleccion } from '../../shared/models/eleccion.model';

@Component({
  selector: 'app-eleccion',
  imports: [CommonModule, DatePipe],
  templateUrl: './eleccion.component.html',
  styleUrl: './eleccion.component.scss',
})
export class EleccionComponent implements OnInit {
  elecciones = signal<Eleccion[]>([]);
  loading = signal(true);
  error = signal('');

  constructor(
    readonly ciudadanoService: CiudadanoService,
    private eleccionService: EleccionService,
    private votoService: VotoService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.eleccionService.findActivas().subscribe({
      next: (data) => {
        this.elecciones.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('No se pudieron cargar las elecciones disponibles.');
        this.loading.set(false);
      },
    });
  }

  seleccionar(eleccion: Eleccion): void {
    const cedula = this.ciudadanoService.ciudadano()?.cedula;
    if (!cedula) return;

    this.votoService.yaVoto(cedula, eleccion.idEleccion).subscribe({
      next: (yaVoto) => {
        if (yaVoto) {
          this.error.set(`Ya registraste tu voto en "${eleccion.nombre}".`);
        } else {
          this.router.navigate(['/votacion', eleccion.idEleccion]);
        }
      },
      error: () => {
        this.router.navigate(['/votacion', eleccion.idEleccion]);
      },
    });
  }

  salir(): void {
    this.ciudadanoService.clearCiudadano();
    this.votoService.clearUltimoVoto();
    this.router.navigate(['/']);
  }
}
