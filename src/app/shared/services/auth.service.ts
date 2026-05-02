import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly API = '/api/registrador';
  private readonly SESSION_KEY = 'registrador_nombre';

  /** Nombre del registrador autenticado (null si no está logueado) */
  readonly registradorNombre = signal<string | null>(
    sessionStorage.getItem(this.SESSION_KEY)
  );

  constructor(private http: HttpClient) {}

  login(usuario: string, password: string): Observable<string> {
    return this.http
      .post(`${this.API}/login`, { usuario, password }, { responseType: 'text' })
      .pipe(
        tap((nombre) => {
          sessionStorage.setItem(this.SESSION_KEY, nombre);
          this.registradorNombre.set(nombre);
        })
      );
  }

  logout(): void {
    sessionStorage.removeItem(this.SESSION_KEY);
    this.registradorNombre.set(null);
  }

  isLoggedIn(): boolean {
    return sessionStorage.getItem(this.SESSION_KEY) !== null;
  }
}
