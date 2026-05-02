import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { VotoService } from '../../shared/services/voto.service';
import { CiudadanoService } from '../../shared/services/ciudadano.service';

@Component({
  selector: 'app-confirmacion',
  imports: [CommonModule, DatePipe],
  templateUrl: './confirmacion.component.html',
  styleUrl: './confirmacion.component.scss',
})
export class ConfirmacionComponent implements OnInit {
  constructor(
    readonly votoService: VotoService,
    private ciudadanoService: CiudadanoService,
    private router: Router
  ) {}

  ngOnInit(): void {
    if (!this.votoService.ultimoVoto()) {
      this.router.navigate(['/eleccion']);
    }
  }

  finalizar(): void {
    this.ciudadanoService.clearCiudadano();
    this.votoService.clearUltimoVoto();
    this.router.navigate(['/']);
  }

  votarEnOtraEleccion(): void {
    this.votoService.clearUltimoVoto();
    this.router.navigate(['/eleccion']);
  }
}
