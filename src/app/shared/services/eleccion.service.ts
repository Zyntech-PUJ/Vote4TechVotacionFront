import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Eleccion } from '../models/eleccion.model';
import { Candidato } from '../models/candidato.model';

@Injectable({
  providedIn: 'root',
})
export class EleccionService {
  private readonly API = '/api/eleccion';

  constructor(private http: HttpClient) {}

  findActivas(): Observable<Eleccion[]> {
    return this.http.get<Eleccion[]>(`${this.API}/activas`);
  }

  findById(id: number): Observable<Eleccion> {
    return this.http.get<Eleccion>(`${this.API}/${id}`);
  }

  findCandidatos(idEleccion: number): Observable<Candidato[]> {
    return this.http.get<Candidato[]>(`${this.API}/${idEleccion}/candidatos`);
  }
}
