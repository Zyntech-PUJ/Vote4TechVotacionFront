import { Injectable, signal } from '@angular/core';

export type TipoMaquina = 'URNA' | 'DOMICILIO';

@Injectable({
  providedIn: 'root',
})
export class MaquinaService {
  private readonly SESSION_KEY = 'maquina_tipo';

  /** Tipo de máquina configurado para esta sesión */
  readonly tipo = signal<TipoMaquina | null>(
    sessionStorage.getItem(this.SESSION_KEY) as TipoMaquina | null
  );

  /**
   * IDs de mesa por tipo según datos semilla:
   *  - URNA: mesas 1-5 (usamos 1 como default)
   *  - DOMICILIO: mesa 6
   */
  private readonly MESA_IDS: Record<TipoMaquina, number> = {
    URNA: 1,
    DOMICILIO: 6,
  };

  configurar(tipo: TipoMaquina): void {
    sessionStorage.setItem(this.SESSION_KEY, tipo);
    this.tipo.set(tipo);
  }

  limpiar(): void {
    sessionStorage.removeItem(this.SESSION_KEY);
    this.tipo.set(null);
  }

  isConfigurado(): boolean {
    return sessionStorage.getItem(this.SESSION_KEY) !== null;
  }

  getMesaId(): number {
    const t = this.tipo();
    return t ? this.MESA_IDS[t] : 1;
  }
}
