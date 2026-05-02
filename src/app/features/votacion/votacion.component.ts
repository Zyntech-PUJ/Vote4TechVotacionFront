import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { CiudadanoService } from '../../shared/services/ciudadano.service';
import { MaquinaService } from '../../shared/services/maquina.service';
import { EleccionService } from '../../shared/services/eleccion.service';
import { VotoService } from '../../shared/services/voto.service';
import { Eleccion } from '../../shared/models/eleccion.model';
import { Candidato } from '../../shared/models/candidato.model';

@Component({
  selector: 'app-votacion',
  imports: [CommonModule],
  templateUrl: './votacion.component.html',
  styleUrl: './votacion.component.scss',
})
export class VotacionComponent implements OnInit {
  eleccion = signal<Eleccion | null>(null);
  candidatos = signal<Candidato[]>([]);
  seleccionado = signal<Candidato | null>(null);
  loading = signal(true);
  submitting = signal(false);
  error = signal('');



  constructor(
    private route: ActivatedRoute,
    private router: Router,
    readonly ciudadanoService: CiudadanoService,
    private eleccionService: EleccionService,
    private votoService: VotoService,
    private maquinaService: MaquinaService
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.eleccionService.findById(id).subscribe({
      next: (data) => {
        this.eleccion.set(data);
        this.candidatos.set(data.candidatos ?? []);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('No se pudo cargar la información de la elección.');
        this.loading.set(false);
      },
    });
  }

  seleccionar(candidato: Candidato): void {
    this.seleccionado.set(candidato);
  }

  confirmarVoto(): void {
    const ciudadano = this.ciudadanoService.ciudadano();
    const eleccion = this.eleccion();
    const candidato = this.seleccionado();

    if (!ciudadano || !eleccion || !candidato) return;

    this.submitting.set(true);
    this.error.set('');

    this.votoService
      .votar({
        cedula: ciudadano.cedula,
        idEleccion: eleccion.idEleccion,
        idMesa: this.maquinaService.getMesaId(),
        tipoSeleccion: 'CANDIDATO',
        idSeleccion: candidato.idCandidato,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.router.navigate(['/confirmacion']);
        },
        error: (err) => {
          this.submitting.set(false);
          if (err.status === 409) {
            this.error.set('Ya registraste tu voto en esta elección.');
          } else {
            this.error.set('Error al registrar el voto. Intente de nuevo.');
          }
        },
      });
  }

  volver(): void {
    this.router.navigate(['/eleccion']);
  }
}
