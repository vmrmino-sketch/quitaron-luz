import { Camera } from 'expo-camera';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { PastelColors } from '@/shared/theme/pastelColors';

export default function PerfilScreen() {
  const auth = useAuth() as any;
  const { usuario, cerrarSesion, tieneHuellaVinculada } = auth;

  const [estadoPermisos, setEstadoPermisos] = useState<string>('Sin verificar');

  const solicitarPermisosApp = async () => {
    try {
      const gps = await Location.requestForegroundPermissionsAsync();
      const cam = await Camera.requestCameraPermissionsAsync();

      const gpsOk = gps.status === 'granted';
      const camOk = cam.status === 'granted';
      setEstadoPermisos(
        `GPS: ${gpsOk ? 'Permitido' : 'Denegado'} · Cámara: ${camOk ? 'Permitida' : 'Denegada'}`
      );

      if (!gpsOk || !camOk) {
        Alert.alert(
          'Permisos pendientes',
          'Para usar el mapa y el escáner QR debes habilitar Ubicación y Cámara en Ajustes del teléfono.',
          [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Abrir Ajustes', onPress: () => Linking.openSettings() },
          ]
        );
      } else {
        Alert.alert('Listo', 'Permisos de GPS y Cámara concedidos correctamente.');
      }
    } catch {
      Linking.openSettings();
    }
  };

  const abrirAjustesSeguridadHuella = async () => {
    if (typeof auth.abrirAjustesSeguridad === 'function') {
      await auth.abrirAjustesSeguridad();
      return;
    }
    if (Platform.OS === 'android') {
      try {
        await IntentLauncher.startActivityAsync(
          IntentLauncher.ActivityAction.SECURITY_SETTINGS
        );
        return;
      } catch {
        // Fallback a ajustes generales
      }
    }
    Linking.openSettings();
  };

  const manejarVincularHuella = async () => {
    try {
      const fnVincular = auth.vincularHuellaActual || auth.vincularHuella || auth.activarHuella;
      if (typeof fnVincular === 'function') {
        await fnVincular();
        Alert.alert('Huella vinculada', 'Ya puedes iniciar sesión con tu huella dactilar.');
      } else {
        await abrirAjustesSeguridadHuella();
      }
    } catch (error: any) {
      Alert.alert(
        'Configurar huella en el teléfono',
        error?.message || 'No se detectó huella configurada. ¿Deseas abrir Ajustes de Seguridad?',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Ir a Ajustes', onPress: abrirAjustesSeguridadHuella },
        ]
      );
    }
  };

  const manejarDesvincularHuella = async () => {
    const fnDesvincular = auth.desvincularHuella || auth.desactivarHuella;
    if (typeof fnDesvincular === 'function') {
      await fnDesvincular();
      Alert.alert('Huella desvinculada', 'Se desactivó el ingreso con huella.');
    } else {
      await abrirAjustesSeguridadHuella();
    }
  };

  const manejarCerrarSesion = async () => {
    await cerrarSesion();
    router.replace('/');
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Text style={styles.titulo}>🪪 Credencial Vecinal</Text>
          <Text style={styles.dato}>Nombre: {usuario?.nombre || 'Vecino'}</Text>
          <Text style={styles.dato}>Usuario: @{usuario?.username || 'usuario'}</Text>
          <Text style={styles.dato}>Correo: {usuario?.email || '-'}</Text>
          <Text style={styles.dato}>Sector: {usuario?.sector_principal || 'Solanda'}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.titulo}>⚙️ Permisos del Dispositivo</Text>
          <Text style={styles.sub}>{estadoPermisos}</Text>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.btn, styles.menta]}
            onPress={solicitarPermisosApp}
          >
            <Text style={styles.btnTexto}>📍 Solicitar Permisos (GPS y Cámara)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.btn, styles.durazno]}
            onPress={() => Linking.openSettings()}
          >
            <Text style={styles.btnTexto}>📲 Abrir Ajustes de la App</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.titulo}>👆 Acceso Biométrico (Huella)</Text>
          <Text style={styles.sub}>
            Estado: {tieneHuellaVinculada ? 'Vinculada en este dispositivo' : 'No vinculada'}
          </Text>

          {!tieneHuellaVinculada ? (
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.btn, styles.lavanda]}
              onPress={manejarVincularHuella}
            >
              <Text style={styles.btnTexto}>👆 Vincular mi Huella Dactilar</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.btn, styles.blanco]}
              onPress={manejarDesvincularHuella}
            >
              <Text style={styles.btnTexto}>Desvincular Huella</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.btn, styles.blanco]}
            onPress={abrirAjustesSeguridadHuella}
          >
            <Text style={styles.btnTexto}>🔐 Ir a Ajustes de Huella / Seguridad</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.btn, styles.rosa]}
          onPress={manejarCerrarSesion}
        >
          <Text style={styles.btnTexto}>🚪 Cerrar Sesión</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: PastelColors.fondo },
  scroll: { padding: 20, gap: 14 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: PastelColors.lavandaBorde,
    gap: 8,
  },
  titulo: { fontSize: 16, fontWeight: '900', color: PastelColors.textoPrincipal },
  dato: { fontSize: 14, color: PastelColors.textoPrincipal, fontWeight: '600' },
  sub: { fontSize: 13, color: PastelColors.textoSecundario },
  btn: {
    marginTop: 4,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRadius: 15,
    paddingVertical: 13,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  menta: { backgroundColor: PastelColors.menta, borderColor: PastelColors.mentaBorde },
  lavanda: { backgroundColor: PastelColors.lavanda, borderColor: PastelColors.lavandaBorde },
  durazno: { backgroundColor: PastelColors.durazno, borderColor: PastelColors.duraznoBorde },
  rosa: { backgroundColor: PastelColors.rosa, borderColor: PastelColors.rosaBorde },
  blanco: { backgroundColor: '#FFFFFF', borderColor: PastelColors.lavandaBorde },
  btnTexto: { fontSize: 14, fontWeight: '900', color: PastelColors.textoPrincipal },
});