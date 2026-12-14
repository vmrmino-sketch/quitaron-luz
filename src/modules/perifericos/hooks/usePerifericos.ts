import { useState, useEffect, useRef } from 'react';
import { Alert, Linking } from 'react-native';
import { useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { Accelerometer, Gyroscope } from 'expo-sensors';
import * as Battery from 'expo-battery';
import { ErrorPeriferico, type FotoElegida, type PuntoGps } from '../contratos';
import { crearDetectorSacudida, interpretarCodigo } from '../logica/perifericosLogica';
import { perifericosService } from '../servicios/perifericosService';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.15:8000/api';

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
      const resp = await fetch(`${API_URL}/reportes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo: titulo.trim(),
          descripcion: descripcion.trim(),
          estado: 'sin_luz',
          latitud: ubicacion.latitud,
          longitud: ubicacion.longitud,
          altitud: ubicacion.altitud ?? null,
        }),
      });

      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

      await perifericosService.vibrarExito();
      await perifericosService.notificarLocal(
        'Reporte registrado en Quitaron Luz',
        `${titulo.trim()} guardado en Supabase.`
      );
      setTitulo('');
      setDescripcion('');
      setFoto(null);
      Alert.alert('Éxito', 'Reporte guardado en la base de datos.');
    } catch {
      Alert.alert('Error de conexión', `No se pudo conectar con ${API_URL}/reportes`);
    } finally {
      setEnviando(false);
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
    compartir,
  };
}