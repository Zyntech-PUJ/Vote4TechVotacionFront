import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Ciudadano } from '../models/ciudadano.model';

@Injectable({
  providedIn: 'root',
})
export class CiudadanoService {
  private readonly API = '/api/ciudadano';

  readonly ciudadano = signal<Ciudadano | null>(null);

  constructor(private http: HttpClient) {}

  findByCedula(cedula: string): Observable<Ciudadano> {
    return this.http.get<Ciudadano>(`${this.API}/${cedula}`).pipe(
      tap((c) => this.ciudadano.set(c))
    );
  }

  clearCiudadano(): void {
    this.ciudadano.set(null);
  }
}
