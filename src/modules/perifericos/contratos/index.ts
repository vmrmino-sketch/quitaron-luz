export type EstadoPermiso = 'concedido' | 'denegado' | 'bloqueado';

export interface PuntoGps {
  latitud: number;
  longitud: number;
  altitud?: number | null;
}

export interface FotoElegida {
  uri: string;
  nombre: string;
  tipo: string;
  bytes?: number;
}

export interface MuestraMovimiento {
  x: number;
  y: number;
  z: number;
}

export class ErrorPeriferico extends Error {
  bloqueado: boolean;
  constructor(mensaje: string, bloqueado = false) {
    super(mensaje);
    this.name = 'ErrorPeriferico';
    this.bloqueado = bloqueado;
  }
}