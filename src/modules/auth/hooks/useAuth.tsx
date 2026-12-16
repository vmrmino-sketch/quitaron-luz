import * as IntentLauncher from 'expo-intent-launcher';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Linking, Platform } from 'react-native';
import { authService, DatosRegistro, UsuarioAuth } from '../servicios/authService';

const KEY_USUARIO = 'quitaron_luz_usuario_v1';
const KEY_TOKEN = 'quitaron_luz_token_v1';

export type Usuario = UsuarioAuth;

interface AuthContextType {
  usuario: Usuario | null;
  cargando: boolean;
  desbloqueoBiometricoDisponible: boolean;
  huellaDisponible: boolean;
  tieneHuellaVinculada: boolean;
  usuarioVinculadoNombre: string | null;
  iniciarSesion: (identificador: string, password: string) => Promise<void>;
  login: (identificador: string, password: string) => Promise<void>;
  registrarCuenta: (datos: DatosRegistro) => Promise<void>;
  registrar: (datos: DatosRegistro) => Promise<void>;
  autenticarConBiometriaAutomatica: () => Promise<boolean>;
  ingresarConHuella: () => Promise<boolean>;
  iniciarConHuella: () => Promise<boolean>;
  vincularHuella: () => Promise<boolean>;
  abrirAjustesSeguridad: () => Promise<void>;
  cerrarSesion: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);
  const [desbloqueoBiometricoDisponible, setDesbloqueoBiometricoDisponible] = useState(false);
  const [tieneHuellaVinculada, setTieneHuellaVinculada] = useState(false);
  const [usuarioVinculadoNombre, setUsuarioVinculadoNombre] = useState<string | null>(null);

  useEffect(() => {
    verificarSesionYBiometriaAlAbrir();
  }, []);

  async function verificarSesionYBiometriaAlAbrir() {
    try {
      const usuarioGuardado = await SecureStore.getItemAsync(KEY_USUARIO);
      const tokenGuardado = await SecureStore.getItemAsync(KEY_TOKEN);

      if (!usuarioGuardado || !tokenGuardado) {
        setCargando(false);
        return;
      }

      const usrParseado: Usuario = JSON.parse(usuarioGuardado);
      setUsuarioVinculadoNombre(usrParseado.nombre || usrParseado.username);

      const tieneHardware = await LocalAuthentication.hasHardwareAsync();
      const tieneHuellasEnTelefono = await LocalAuthentication.isEnrolledAsync();
      const puedeUsarBiometria = tieneHardware && tieneHuellasEnTelefono;

      setDesbloqueoBiometricoDisponible(puedeUsarBiometria);
      setTieneHuellaVinculada(puedeUsarBiometria);

      if (puedeUsarBiometria) {
        const resultado = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Desbloquea QUITaronLUZ con tu huella',
          cancelLabel: 'Usar contraseña',
          disableDeviceFallback: false,
        });

        if (resultado.success) {
          setUsuario(usrParseado);
        }
      } else {
        setUsuario(usrParseado);
      }
    } catch {
      // Si el usuario cancela la huella, permanece en LoginScreen
    } finally {
      setCargando(false);
    }
  }

  async function guardarCredencialLocal(usr: UsuarioAuth, token: string): Promise<Usuario> {
    const tieneHardware = await LocalAuthentication.hasHardwareAsync();
    const tieneHuellas = await LocalAuthentication.isEnrolledAsync();
    const disponible = tieneHardware && tieneHuellas;

    const usuarioActualizado: Usuario = {
      ...usr,
      sector_principal: usr.sector_principal || 'Solanda',
      huella_activa: disponible,
    };

    await SecureStore.setItemAsync(KEY_USUARIO, JSON.stringify(usuarioActualizado));
    await SecureStore.setItemAsync(KEY_TOKEN, token);

    setDesbloqueoBiometricoDisponible(disponible);
    setTieneHuellaVinculada(disponible);
    setUsuarioVinculadoNombre(usuarioActualizado.nombre || usuarioActualizado.username);

    return usuarioActualizado;
  }

  async function registrarCuenta(datos: DatosRegistro) {
    setCargando(true);
    try {
      const res = await authService.registrar(datos);
      const usr = await guardarCredencialLocal(res.usuario, res.token);
      setUsuario(usr);
    } finally {
      setCargando(false);
    }
  }

  async function iniciarSesion(identificador: string, password: string) {
    setCargando(true);
    try {
      const res = await authService.login(identificador, password);
      const usr = await guardarCredencialLocal(res.usuario, res.token);
      setUsuario(usr);
    } finally {
      setCargando(false);
    }
  }

  async function autenticarConBiometriaAutomatica(): Promise<boolean> {
    const usuarioGuardado = await SecureStore.getItemAsync(KEY_USUARIO);
    if (!usuarioGuardado) return false;

    const resultado = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Ingresa con la huella de tu teléfono',
      cancelLabel: 'Cancelar',
      disableDeviceFallback: false,
    });

    if (resultado.success) {
      setUsuario(JSON.parse(usuarioGuardado));
      return true;
    }
    return false;
  }

  async function abrirAjustesSeguridad(): Promise<void> {
    if (Platform.OS === 'android') {
      try {
        await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.SECURITY_SETTINGS);
        return;
      } catch {
        // Fallback a ajustes generales
      }
    }
    await Linking.openSettings();
  }

  async function cerrarSesion() {
    setUsuario(null);
  }

  return (
    <AuthContext.Provider
      value={{
        usuario,
        cargando,
        desbloqueoBiometricoDisponible,
        huellaDisponible: desbloqueoBiometricoDisponible,
        tieneHuellaVinculada,
        usuarioVinculadoNombre,
        iniciarSesion,
        login: iniciarSesion,
        registrarCuenta,
        registrar: registrarCuenta,
        autenticarConBiometriaAutomatica,
        ingresarConHuella: autenticarConBiometriaAutomatica,
        iniciarConHuella: autenticarConBiometriaAutomatica,
        vincularHuella: autenticarConBiometriaAutomatica,
        abrirAjustesSeguridad,
        cerrarSesion,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}