import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Linking, Platform } from 'react-native';
import * as IntentLauncher from 'expo-intent-launcher';
import type { DatosRegistro, SesionGuardada, UsuarioAuth } from '../contratos';
import { validarLogin, validarRegistro } from '../logica/authLogica';
import { authService } from '../servicios/authService';

interface ContextoAuthValor {
  cargando: boolean;
  usuario: UsuarioAuth | null;
  token: string | null;
  tieneHuellaVinculada: boolean;
  usuarioVinculadoNombre: string | null;
  iniciarSesion: (identificador: string, password: string) => Promise<void>;
  registrarCuenta: (datos: DatosRegistro, confirmar: string) => Promise<void>;
  iniciarConHuella: () => Promise<void>;
  alternarHuella: (activar: boolean) => Promise<{ requiereAjustes?: boolean; mensaje?: string }>;
  abrirAjustesSeguridad: () => Promise<void>;
  cerrarSesion: () => Promise<void>;
}

const AuthContext = createContext<ContextoAuthValor | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [cargando, setCargando] = useState(true);
  const [sesion, setSesion] = useState<SesionGuardada | null>(null);

  useEffect(() => {
    authService
      .leerSesionLocal()
      .then((guardada) => setSesion(guardada))
      .finally(() => setCargando(false));
  }, []);

  const abrirAjustesSeguridad = async () => {
    if (Platform.OS === 'android') {
      try {
        await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.SECURITY_SETTINGS);
        return;
      } catch {}
    }
    await Linking.openSettings();
  };

  const iniciarSesion = async (identificador: string, password: string) => {
    const err = validarLogin(identificador, password);
    if (err) throw new Error(err);

    const res = await authService.login(identificador.trim(), password);
    const nueva: SesionGuardada = {
      token: res.token,
      usuario: res.usuario,
      activa: true,
    };
    await authService.guardarSesionLocal(nueva);
    setSesion(nueva);
  };

  const registrarCuenta = async (datos: DatosRegistro, confirmar: string) => {
    const err = validarRegistro(datos, confirmar);
    if (err) throw new Error(err);

    const res = await authService.registrar(datos);
    const nueva: SesionGuardada = {
      token: res.token,
      usuario: res.usuario,
      activa: true,
    };
    await authService.guardarSesionLocal(nueva);
    setSesion(nueva);
  };

  const iniciarConHuella = async () => {
    if (!sesion || !sesion.usuario?.huella_activa || !sesion.token) {
      throw new Error('Primero inicia sesión con tu cuenta y activa la huella en tu Perfil.');
    }

    const estado = await authService.estadoBiometriaDispositivo();
    if (!estado.compatible) {
      throw new Error('Este teléfono no cuenta con lector biométrico.');
    }
    if (!estado.enrolado) {
      throw new Error('NO_ENROLADO');
    }

    const ok = await authService.verificarHuellaDispositivo(
      `Ingresar como @${sesion.usuario.username}`
    );
    if (!ok) {
      throw new Error('Verificación biométrica cancelada o no reconocida.');
    }

    const res = await authService.loginConHuella(sesion.token);
    const reactivada: SesionGuardada = {
      token: res.token,
      usuario: res.usuario,
      activa: true,
    };
    await authService.guardarSesionLocal(reactivada);
    setSesion(reactivada);
  };

  const alternarHuella = async (activar: boolean) => {
    if (!sesion?.activa || !sesion.token) {
      return { mensaje: 'Debes tener tu sesión abierta.' };
    }

    if (activar) {
      const estado = await authService.estadoBiometriaDispositivo();
      if (!estado.compatible) {
        return { mensaje: 'Tu dispositivo no soporta huella dactilar.' };
      }
      if (!estado.enrolado) {
        return {
          requiereAjustes: true,
          mensaje:
            'No tienes ninguna huella registrada en este teléfono. Ve a Ajustes > Seguridad para agregar tu huella.',
        };
      }
      const confirmada = await authService.verificarHuellaDispositivo(
        'Confirma tu huella para vincularla a tu cuenta'
      );
      if (!confirmada) {
        return { mensaje: 'No se confirmó la huella dactilar.' };
      }
    }

    const usuarioActualizado = await authService.actualizarHuellaRemota(sesion.token, activar);
    const actualizada: SesionGuardada = {
      ...sesion,
      usuario: usuarioActualizado,
    };
    await authService.guardarSesionLocal(actualizada);
    setSesion(actualizada);
    return {};
  };

  const cerrarSesion = async () => {
    if (!sesion) return;
    if (sesion.usuario?.huella_activa) {
      const pausada: SesionGuardada = { ...sesion, activa: false };
      await authService.guardarSesionLocal(pausada);
      setSesion(pausada);
    } else {
      await authService.limpiarSesionLocal();
      setSesion(null);
    }
  };

  const valor = useMemo<ContextoAuthValor>(
    () => ({
      cargando,
      usuario: sesion?.activa ? sesion.usuario : null,
      token: sesion?.activa ? sesion.token : null,
      tieneHuellaVinculada: Boolean(!sesion?.activa && sesion?.usuario?.huella_activa && sesion?.token),
      usuarioVinculadoNombre: sesion?.usuario?.username ?? null,
      iniciarSesion,
      registrarCuenta,
      iniciarConHuella,
      alternarHuella,
      abrirAjustesSeguridad,
      cerrarSesion,
    }),
    [cargando, sesion]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
