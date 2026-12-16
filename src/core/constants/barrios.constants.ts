export interface BarrioBase {
  id: string;
  grupoId: string;
  nombre: string;
  sector: string;
  latitud: number;
  longitud: number;
  radioMetros: number;
  colorPastel: string;
  bordePastel: string;
}

export const BARRIOS_QUITO: BarrioBase[] = [
  {
    id: 'solanda',
    grupoId: 'grupo-solanda',
    nombre: 'Solanda',
    sector: 'Sur de Quito',
    latitud: -0.2756,
    longitud: -78.5425,
    radioMetros: 1300,
    colorPastel: '#E2ECE7',
    bordePastel: '#8AAFA0',
  },
  {
    id: 'centro-historico',
    grupoId: 'grupo-centro',
    nombre: 'Centro Histórico',
    sector: 'Centro de Quito',
    latitud: -0.2201,
    longitud: -78.5123,
    radioMetros: 1200,
    colorPastel: '#F3EAD8',
    bordePastel: '#C8A96E',
  },
  {
    id: 'la-carolina',
    grupoId: 'grupo-carolina',
    nombre: 'La Carolina',
    sector: 'Norte de Quito',
    latitud: -0.1843,
    longitud: -78.4846,
    radioMetros: 1300,
    colorPastel: '#E4E8F0',
    bordePastel: '#97A4BD',
  },
];