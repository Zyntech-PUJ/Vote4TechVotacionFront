export interface CreateVoto {
  cedula: string;
  idEleccion: number;
  idMesa: number;
  tipoSeleccion: 'CANDIDATO' | 'LISTA';
  idSeleccion: number;
}

export interface ResponseVoto {
  votoId: string;
  idEleccion: number;
  idMesa: number;
  timestamp: string;
  mensaje: string;
}
