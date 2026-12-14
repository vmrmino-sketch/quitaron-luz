import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import type { DatosRegistro, RespuestaAuth, SesionGuardada, UsuarioAuth } from '../contratos';

const CLAVE_SESION = 'quitaron_luz_sesion_v1';

function obtenerBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, '');
  return 'http://192.168.1.3:8000/api';
}

async function peticionAuth<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  const url = `${obtenerBaseUrl()}${ruta}`;
  const resp = await fetch(url, {
    ...opciones,
    headers: {
      'Content-Type': 'application/json',
      ...(opciones.headers || {}),
    },
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data.error || data.detail || `Error HTTP ${resp.status}`);
  }
  return data as T;
}

export const authService = {
  async registrar(datos: DatosRegistro): Promise<RespuestaAuth> {
    return peticionAuth<RespuestaAuth>('/auth/registro', {
      method: 'POST',
      body: JSON.stringify(datos),
    });
  },

  async login(identificador: string, password: string): Promise<RespuestaAuth> {
    return peticionAuth<RespuestaAuth>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identificador, password }),
    });
  },

  async loginConHuella(tokenPrevio: string): Promise<RespuestaAuth> {
    return peticionAuth<RespuestaAuth>('/auth/login-huella', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenPrevio}` },
    });
  },

  async actualizarHuellaRemota(token: string, huellaActiva: boolean): Promise<UsuarioAuth> {
    const res = await peticionAuth<{ usuario: UsuarioAuth }>('/auth/huella', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ huella_activa: huellaActiva }),
    });
    return res.usuario;
  },

  async guardarSesionLocal(sesion: SesionGuardada): Promise<void> {
    await SecureStore.setItemAsync(CLAVE_SESION, JSON.stringify(sesion));
  },

  async leerSesionLocal(): Promise<SesionGuardada | null> {
    try {
      const crudo = await SecureStore.getItemAsync(CLAVE_SESION);
      return crudo ? (JSON.parse(crudo) as SesionGuardada) : null;
    } catch {
      return null;
    }
  },

  async limpiarSesionLocal(): Promise<void> {
    await SecureStore.deleteItemAsync(CLAVE_SESION);
  },

  async estadoBiometriaDispositivo(): Promise<{ compatible: boolean; enrolado: boolean }> {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    const enrolado = compatible ? await LocalAuthentication.isEnrolledAsync() : false;
    return { compatible, enrolado };
  },

  async verificarHuellaDispositivo(motivo: string): Promise<boolean> {
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: motivo,
      cancelLabel: 'Cancelar',
      disableDeviceFallback: false,
    });
    return res.success;
  },
};
