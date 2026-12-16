import { supabase } from '@/core/config/supabase';
import { BarrioBase } from '@/core/constants/barrios.constants';
import * as Device from 'expo-device';
import { useCallback, useEffect, useState } from 'react';

export interface MensajeBarrio {
  id: string;
  barrio_id: string;
  autor: string;
  contenido: string;
  created_at: string;
}

export function useChatBarrio(barrioActivo: BarrioBase) {
  const [mensajes, setMensajes] = useState<MensajeBarrio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);

  const autorActual = Device.deviceName || 'Vecino UIO';

  const cargarMensajes = useCallback(async () => {
    setCargando(true);
    const { data, error } = await supabase
      .from('mensajes_barrio')
      .select('*')
      .eq('barrio_id', barrioActivo.id) // Aislamiento estricto: solo este barrio
      .order('created_at', { ascending: true });

    if (!error && data) {
      setMensajes(data as MensajeBarrio[]);
    }
    setCargando(false);
  }, [barrioActivo.id]);

  useEffect(() => {
    setMensajes([]); // Limpia vista al cambiar de barrio
    cargarMensajes();

    const canal = supabase
      .channel(`chat-barrio-${barrioActivo.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'mensajes_barrio',
          filter: `barrio_id=eq.${barrioActivo.id}`,
        },
        (payload) => {
          const nuevo = payload.new as MensajeBarrio;
          setMensajes((prev) =>
            prev.some((m) => m.id === nuevo.id) ? prev : [...prev, nuevo]
          );
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'mensajes_barrio',
          filter: `barrio_id=eq.${barrioActivo.id}`,
        },
        (payload) => {
          const actualizado = payload.new as MensajeBarrio;
          setMensajes((prev) =>
            prev.map((m) => (m.id === actualizado.id ? actualizado : m))
          );
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'mensajes_barrio',
        },
        (payload) => {
          const idEliminado = (payload.old as Partial<MensajeBarrio>)?.id;
          if (idEliminado) {
            setMensajes((prev) => prev.filter((m) => m.id !== idEliminado));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [barrioActivo.id, cargarMensajes]);

  const enviarMensaje = async (texto: string) => {
    const limpio = texto.trim();
    if (!limpio) return { error: null };

    setEnviando(true);

    const { data, error } = await supabase
      .from('mensajes_barrio')
      .insert({
        barrio_id: barrioActivo.id,
        autor: autorActual,
        contenido: limpio,
      })
      .select()
      .single();

    if (!error && data) {
      const insertado = data as MensajeBarrio;
      setMensajes((prev) =>
        prev.some((m) => m.id === insertado.id) ? prev : [...prev, insertado]
      );
    }

    setEnviando(false);
    return { error };
  };

  const editarMensaje = async (mensaje: MensajeBarrio, nuevoTexto: string) => {
    const limpio = nuevoTexto.trim();
    if (!limpio) {
      return { error: new Error('El mensaje no puede quedar vacío.') };
    }
    if (mensaje.autor !== autorActual) {
      return { error: new Error('Solo puedes editar tus propios mensajes.') };
    }

    setEnviando(true);
    const { data, error } = await supabase
      .from('mensajes_barrio')
      .update({ contenido: limpio })
      .eq('id', mensaje.id)
      .eq('autor', autorActual)
      .select()
      .single();

    if (!error && data) {
      const actualizado = data as MensajeBarrio;
      setMensajes((prev) =>
        prev.map((m) => (m.id === actualizado.id ? actualizado : m))
      );
    }

    setEnviando(false);
    return { error };
  };

  const eliminarMensaje = async (mensaje: MensajeBarrio) => {
    if (mensaje.autor !== autorActual) {
      return { error: new Error('Solo puedes eliminar tus propios mensajes.') };
    }

    const { error } = await supabase
      .from('mensajes_barrio')
      .delete()
      .eq('id', mensaje.id)
      .eq('autor', autorActual);

    if (!error) {
      setMensajes((prev) => prev.filter((m) => m.id !== mensaje.id));
    }

    return { error };
  };

  return {
    mensajes,
    cargando,
    enviando,
    autorActual,
    enviarMensaje,
    editarMensaje,
    eliminarMensaje,
  };
}