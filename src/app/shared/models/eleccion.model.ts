import { Candidato } from './candidato.model';

export interface Eleccion {
  idEleccion: number;
  nombre: string;
  fechaInicio: string;
  fechaFinalizacion: string;
  tipo: string;
  listaAbierta: boolean;
  estado: string;
  candidatos?: Candidato[];
}
