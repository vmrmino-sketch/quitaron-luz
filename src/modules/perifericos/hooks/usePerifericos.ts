import * as Battery from 'expo-battery';
import { useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { Accelerometer, Gyroscope } from 'expo-sensors';
import { useEffect, useRef, useState } from 'react';
import { Alert, Linking } from 'react-native';
import { ErrorPeriferico, type FotoElegida, type PuntoGps } from '../contratos';
import { crearDetectorSacudida, interpretarCodigo } from '../logica/perifericosLogica';
import { perifericosService } from '../servicios/perifericosService';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export function usePerifericos() {
  const [permisoCamara, pedirPermisoCamara] = useCameraPermissions();
  const [zoom, setZoom] = useState(0);
  const [lenteActiva, setLenteActiva] = useState<'0.6x' | '1x' | '2x'>('1x');
  const [modoEscaner, setModoEscaner] = useState(false);
  const [codigoDetectado, setCodigoDetectado] = useState<string | null>(null);
  const [foto, setFoto] = useState<FotoElegida | null>(null);
  const qrLeidoRef = useRef(false);

  const [ubicacion, setUbicacion] = useState<PuntoGps | null>(null);
  const [errorGps, setErrorGps] = useState<{ msg: string; bloqueado: boolean } | null>(null);

  const [gyro, setGyro] = useState({ x: 0, y: 0, z: 0 });
  const [sacudidas, setSacudidas] = useState(0);
  const [bateria, setBateria] = useState<{ nivel: number; estado: string } | null>(null);

  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [ultimoReporteCreado, setUltimoReporteCreado] = useState<{ id: string | number; titulo: string } | null>(null);
  const [eliminando, setEliminando] = useState(false);

  const leerBateria = async () => {
    const nivel = await Battery.getBatteryLevelAsync();
    const estado = await Battery.getBatteryStateAsync();
    setBateria({
      nivel: Math.round(nivel * 100),
      estado: estado === Battery.BatteryState.CHARGING ? 'Cargando' : 'En uso',
    });
  };

  useEffect(() => {
    Gyroscope.setUpdateInterval(500);
    const subGyro = Gyroscope.addListener(setGyro);

    const detectarSacudida = crearDetectorSacudida(2.3, 1000);
    Accelerometer.setUpdateInterval(200);
    const subAccel = Accelerometer.addListener((muestra) => {
      if (detectarSacudida(muestra)) {
        setSacudidas((prev) => prev + 1);
        void perifericosService.vibrarExito();
        void leerBateria();
      }
    });

    void leerBateria();

    return () => {
      subGyro.remove();
      subAccel.remove();
    };
  }, []);

  const cambiarLente = (lente: '0.6x' | '1x' | '2x') => {
    setLenteActiva(lente);
    if (lente === '0.6x') setZoom(0);
    if (lente === '1x') setZoom(0.15);
    if (lente === '2x') setZoom(0.5);
  };

  const manejarEscaneo = ({ data }: BarcodeScanningResult) => {
    if (qrLeidoRef.current) return;
    const resultado = interpretarCodigo(data);
    if (resultado.tipo === 'vacio') return;

    qrLeidoRef.current = true;
    void perifericosService.vibrarExito();
    setModoEscaner(false);
    setCodigoDetectado(
      resultado.tipo === 'reporte' ? `ID Reporte: ${resultado.id}` : `Código leído: ${resultado.texto}`
    );
  };

  const alternarEscaner = () => {
    qrLeidoRef.current = false;
    setModoEscaner((prev) => !prev);
  };

  const solicitarGps = async () => {
    setErrorGps(null);
    try {
      const punto = await perifericosService.obtenerUbicacion();
      setUbicacion(punto);
      void perifericosService.vibrarExito();
    } catch (err) {
      if (err instanceof ErrorPeriferico) {
        setErrorGps({ msg: err.message, bloqueado: err.bloqueado });
      }
    }
  };

  const capturarFoto = async (origen: 'camara' | 'galeria') => {
    try {
      const elegida = await perifericosService.elegirFoto(origen);
      if (elegida) {
        setFoto(elegida);
        void perifericosService.vibrarExito();
        Alert.alert('Foto lista', 'Evidencia cargada. Ahora guarda el reporte abajo.');
      }
    } catch (err) {
      if (err instanceof ErrorPeriferico) {
        Alert.alert(
          'Permiso / Validación',
          err.message,
          err.bloqueado
            ? [{ text: 'Cancelar' }, { text: 'Abrir Ajustes', onPress: () => void Linking.openSettings() }]
            : [{ text: 'Entendido' }]
        );
      }
    }
  };

  const obtenerBarrioIdValido = async (lat: number, lng: number): Promise<string | number> => {
    const resp = await fetch(`${SUPABASE_URL}/rest/v1/barrios?select=*`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
    });
    if (!resp.ok) throw new Error('No se pudo obtener el barrio.');
    const barrios = await resp.json();
    if (!Array.isArray(barrios) || barrios.length === 0) {
      throw new Error('No hay barrios registrados.');
    }

    let elegido = barrios[0];
    let menorDist = Infinity;
    for (const b of barrios) {
      if (typeof b.latitud === 'number' && typeof b.longitud === 'number') {
        const d = Math.hypot(b.latitud - lat, b.longitud - lng);
        if (d < menorDist) {
          menorDist = d;
          elegido = b;
        }
      }
    }
    return elegido.id;
  };

  const guardarReporte = async () => {
    if (!titulo.trim() || !descripcion.trim()) {
      Alert.alert('Campos requeridos', 'Ingresa el título y la descripción del reporte.');
      return;
    }
    if (!ubicacion) {
      Alert.alert('Ubicación requerida', 'Presiona "Obtener GPS y Altura" antes de guardar.');
      return;
    }

    const auth = await perifericosService.autenticarBiometria(
      'Confirma tu identidad para registrar el reporte'
    );
    if (auth === 'rechazado') {
      Alert.alert('Verificación fallida', 'No se pudo confirmar tu identidad.');
      return;
    }

    setEnviando(true);
    try {
      const barrioId = await obtenerBarrioIdValido(ubicacion.latitud, ubicacion.longitud);
      const tituloLimpio = titulo.trim();

      const candidatosEstado = [undefined, 'pendiente', 'activo', 'abierto', 'reportado'];
      let nuevo: any = null;
      let ultimoError = '';

      for (const estadoVal of candidatosEstado) {
        const payload: Record<string, any> = {
          titulo: tituloLimpio,
          descripcion: descripcion.trim(),
          tipo: 'luz',
          latitud: ubicacion.latitud,
          longitud: ubicacion.longitud,
          barrio_id: barrioId,
        };
        if (estadoVal !== undefined) {
          payload.estado = estadoVal;
        }

        const resp = await fetch(`${SUPABASE_URL}/rest/v1/reportes`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
            Prefer: 'return=representation',
          },
          body: JSON.stringify(payload),
        });

        if (resp.ok) {
          const creados = await resp.json();
          nuevo = Array.isArray(creados) ? creados[0] : creados;
          break;
        }
        ultimoError = await resp.text();
        if (!ultimoError.includes('reportes_estado_check')) {
          throw new Error(ultimoError || `HTTP ${resp.status}`);
        }
      }

      if (!nuevo) {
        throw new Error(ultimoError || 'No se pudo insertar el reporte.');
      }

      if (nuevo?.id) {
        setUltimoReporteCreado({ id: nuevo.id, titulo: tituloLimpio });
      }

      try {
        await perifericosService.vibrarExito();
        await perifericosService.notificarLocal(
          'Reporte registrado en QUITaronLUZ',
          `${tituloLimpio} guardado.`
        );
      } catch {
        // En Expo Go Android el canal de notificaciones puede lanzar NullPointerException; ignorar
      }

      setTitulo('');
      setDescripcion('');
      setFoto(null);
      Alert.alert('Éxito', 'Reporte guardado.');
    } catch (err: any) {
      Alert.alert('Error al guardar', err?.message || 'No se pudo guardar el reporte.');
    } finally {
      setEnviando(false);
    }
  };

  const eliminarReporteCreado = async () => {
    if (!ultimoReporteCreado) return;
    setEliminando(true);
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/rest/v1/reportes?id=eq.${encodeURIComponent(String(ultimoReporteCreado.id))}`,
        {
          method: 'DELETE',
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
        }
      );

      if (!resp.ok) {
        const detalle = await resp.text();
        throw new Error(detalle || `HTTP ${resp.status}`);
      }

      try {
        await perifericosService.vibrarExito();
      } catch {
        // Ignorar si falla vibración
      }
      setUltimoReporteCreado(null);
      Alert.alert('Eliminado', 'El reporte se eliminó en tiempo real.');
    } catch (err: any) {
      Alert.alert('Error al eliminar', err?.message || 'No se pudo eliminar el reporte.');
    } finally {
      setEliminando(false);
    }
  };

  const compartir = () => {
    if (!ubicacion || !titulo.trim()) return;
    void perifericosService.compartirReporte(
      titulo,
      descripcion,
      ubicacion.latitud,
      ubicacion.longitud
    );
  };

  return {
    permisoCamara,
    pedirPermisoCamara,
    zoom,
    lenteActiva,
    cambiarLente,
    modoEscaner,
    alternarEscaner,
    manejarEscaneo,
    codigoDetectado,
    foto,
    capturarFoto,
    ubicacion,
    errorGps,
    solicitarGps,
    gyro,
    sacudidas,
    bateria,
    titulo,
    setTitulo,
    descripcion,
    setDescripcion,
    enviando,
    guardarReporte,
    ultimoReporteCreado,
    eliminando,
    eliminarReporteCreado,
    compartir,
  };
}