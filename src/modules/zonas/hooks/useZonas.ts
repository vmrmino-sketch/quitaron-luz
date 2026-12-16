import { supabase } from '@/core/config/supabase';
import { BARRIOS_QUITO, BarrioBase } from '@/core/constants/barrios.constants';
import { useCallback, useEffect, useState } from 'react';

export interface ZonaMonitoreada extends BarrioBase {
  puntoCardinal: string;
  esBase: boolean;
}

export interface EstadisticasZona {
  reportesActivos: number;
  reportesResueltos: number;
  mensajesChat: number;
}

const PALETA_NUEVAS_ZONAS = [
  { colorPastel: '#E2ECE7', bordePastel: '#8AAFA0' },
  { colorPastel: '#F3EAD8', bordePastel: '#C8A96E' },
  { colorPastel: '#E4E8F0', bordePastel: '#97A4BD' },
  { colorPastel: '#EFE6E2', bordePastel: '#C4A396' },
];

export function useZonas() {
  const [zonas, setZonas] = useState<ZonaMonitoreada[]>(
    BARRIOS_QUITO.map((b, i) => ({
      ...b,
      puntoCardinal: i === 0 ? 'Sur' : i === 1 ? 'Centro' : 'Norte',
      esBase: true,
    }))
  );
  const [zonaSeleccionada, setZonaSeleccionada] = useState<ZonaMonitoreada | null>(null);
  const [estadisticas, setEstadisticas] = useState<Record<string, EstadisticasZona>>({});
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const cargarZonasYMetricas = useCallback(async () => {
    setCargando(true);

    const [resZonas, resReportes, resMensajes] = await Promise.all([
      supabase.from('zonas_monitoreadas').select('*').order('created_at', { ascending: true }),
      supabase.from('reportes').select('id, barrio_id, votos_solucion, resuelto_at'),
      supabase.from('mensajes_barrio').select('id, barrio_id'),
    ]);

    let listaFinal: ZonaMonitoreada[] = zonas;

    if (!resZonas.error && resZonas.data && resZonas.data.length > 0) {
      listaFinal = resZonas.data.map((d: any, index: number) => {
        const base = BARRIOS_QUITO.find((b) => b.id === d.id);
        const paleta = PALETA_NUEVAS_ZONAS[index % PALETA_NUEVAS_ZONAS.length];

        return {
          id: d.id,
          grupoId: base?.grupoId || `grupo-${d.id}`,
          nombre: d.nombre,
          sector: d.sector,
          puntoCardinal: d.punto_cardinal || 'Norte',
          esBase: Boolean(d.es_base),
          latitud: Number(d.latitud) || -0.1843,
          longitud: Number(d.longitud) || -78.4846,
          radioMetros: base?.radioMetros ?? 1200,
          colorPastel: base?.colorPastel || paleta.colorPastel,
          bordePastel: base?.bordePastel || paleta.bordePastel,
        };
      });
    }

    const reportes = resReportes.data || [];
    const mensajes = resMensajes.data || [];
    const mapaStats: Record<string, EstadisticasZona> = {};

    for (const zona of listaFinal) {
      const repsZona = reportes.filter((r: any) => r.barrio_id === zona.id);
      const resueltos = repsZona.filter(
        (r: any) => (r.votos_solucion || 0) >= 3 || Boolean(r.resuelto_at)
      ).length;
      const activos = repsZona.length - resueltos;
      const msgs = mensajes.filter((m: any) => m.barrio_id === zona.id).length;

      mapaStats[zona.id] = {
        reportesActivos: activos,
        reportesResueltos: resueltos,
        mensajesChat: msgs,
      };
    }

    setZonas(listaFinal);
    setEstadisticas(mapaStats);
    setCargando(false);
  }, []);

  useEffect(() => {
    cargarZonasYMetricas();
  }, [cargarZonasYMetricas]);

  const agregarZona = async (params: {
    nombre: string;
    sector: string;
    puntoCardinal?: string;
    latitud?: number | string;
    longitud?: number | string;
  }) => {
    const nombreLimpio = params.nombre.trim();
    const sectorLimpio = params.sector.trim() || 'Quito';
    const cardinalLimpio = params.puntoCardinal?.trim() || 'Norte';

    if (!nombreLimpio) {
      return { error: new Error('Escribe o elige una zona en el mapa antes de guardar.') };
    }

    const slug = nombreLimpio
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const idUnico = slug || `zona-${Date.now()}`;
    if (zonas.some((z) => z.id === idUnico)) {
      return { error: new Error('Esa zona ya está registrada.') };
    }

    const latNum =
      typeof params.latitud === 'number'
        ? params.latitud
        : parseFloat((params.latitud || '').replace(',', '.'));
    const lngNum =
      typeof params.longitud === 'number'
        ? params.longitud
        : parseFloat((params.longitud || '').replace(',', '.'));

    const latFinal = !Number.isNaN(latNum) && latNum !== 0 ? latNum : -0.1843;
    const lngFinal = !Number.isNaN(lngNum) && lngNum !== 0 ? lngNum : -78.4846;

    setGuardando(true);
    const { error } = await supabase.from('zonas_monitoreadas').insert({
      id: idUnico,
      nombre: nombreLimpio,
      sector: sectorLimpio,
      punto_cardinal: cardinalLimpio,
      latitud: latFinal,
      longitud: lngFinal,
      es_base: false,
    });

    if (!error) {
      await cargarZonasYMetricas();
    }

    setGuardando(false);
    return { error };
  };

  return {
    zonas,
    zonaSeleccionada,
    setZonaSeleccionada,
    estadisticas,
    cargando,
    guardando,
    agregarZona,
    recargar: cargarZonasYMetricas,
  };
}