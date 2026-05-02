import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { CreateVoto, ResponseVoto } from '../models/voto.model';
import PouchDB from 'pouchdb-browser';

@Injectable({
  providedIn: 'root',
})
export class VotoService {
  private readonly API = '/api/voto';
  private db: any;

  readonly ultimoVoto = signal<ResponseVoto | null>(null);

  constructor(private http: HttpClient) {
    this.db = new PouchDB('votos-locales');
  }

  votar(dto: CreateVoto): Observable<ResponseVoto> {
    return this.http.post<ResponseVoto>(`${this.API}/votar`, dto).pipe(
      tap((response) => {
        this.ultimoVoto.set(response);
        // Guardar recibo localmente en PouchDB (sin cédula)
        this.db.put({
          _id: response.votoId,
          idEleccion: response.idEleccion,
          idMesa: response.idMesa,
          timestamp: response.timestamp,
        }).catch(() => {
          // Falló la escritura local — el voto ya fue aceptado en el servidor
        });
      })
    );
  }

  yaVoto(cedula: string, idEleccion: number): Observable<boolean> {
    return this.http.get<boolean>(`${this.API}/ya-voto/${cedula}/${idEleccion}`);
  }

  clearUltimoVoto(): void {
    this.ultimoVoto.set(null);
  }
}
