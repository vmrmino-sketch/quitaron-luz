import { supabase } from '@/core/config/supabase';
import { BARRIOS_QUITO, BarrioBase } from '@/core/constants/barrios.constants';
import { useCallback, useEffect, useState } from 'react';

const PALETA_ZONAS = [
  { colorPastel: '#E2ECE7', bordePastel: '#8AAFA0' },
  { colorPastel: '#F3EAD8', bordePastel: '#C8A96E' },
  { colorPastel: '#E4E8F0', bordePastel: '#97A4BD' },
  { colorPastel: '#EFE6E2', bordePastel: '#C4A396' },
];

export function useBarrios(barrioInicialId?: string) {
  const [barrios, setBarrios] = useState<BarrioBase[]>(BARRIOS_QUITO);
  const [barrioActivo, setBarrioActivo] = useState<BarrioBase>(BARRIOS_QUITO[0]);
  const [cargando, setCargando] = useState(false);

  const cargarBarrios = useCallback(async () => {
    setCargando(true);
    const { data, error } = await supabase
      .from('zonas_monitoreadas')
      .select('*')
      .order('created_at', { ascending: true });

    if (!error && data && data.length > 0) {
      const mapeados: BarrioBase[] = data.map((d: any, index: number) => {
        const base = BARRIOS_QUITO.find((b) => b.id === d.id);
        const paleta = PALETA_ZONAS[index % PALETA_ZONAS.length];

        return {
          id: d.id,
          grupoId: base?.grupoId || `grupo-${d.id}`,
          nombre: d.nombre,
          sector: d.sector,
          latitud: Number(d.latitud) || -0.1843,
          longitud: Number(d.longitud) || -78.4846,
          radioMetros: base?.radioMetros ?? 1200,
          colorPastel: base?.colorPastel || paleta.colorPastel,
          bordePastel: base?.bordePastel || paleta.bordePastel,
        };
      });

      setBarrios(mapeados);

      if (barrioInicialId) {
        const encontrado = mapeados.find((b) => b.id === barrioInicialId);
        if (encontrado) setBarrioActivo(encontrado);
      }
    }

    setCargando(false);
  }, [barrioInicialId]);

  useEffect(() => {
    cargarBarrios();
  }, [cargarBarrios]);

  return {
    barrios,
    barrioActivo,
    seleccionarBarrio: setBarrioActivo,
    recargarBarrios: cargarBarrios,
    cargando,
  };
}