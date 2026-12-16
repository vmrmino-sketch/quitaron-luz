import { useAuth } from '@/modules/auth/hooks/useAuth';
import { PastelColors } from '@/shared/theme/pastelColors';
import { Camera } from 'expo-camera';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function PerfilScreen() {
  const { usuario, cerrarSesion, desbloqueoBiometricoDisponible } = useAuth();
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
          <Text style={styles.titulo}>👆 Acceso Biométrico Automático</Text>
          <Text style={styles.sub}>
            {desbloqueoBiometricoDisponible
              ? 'Activo: Al abrir la app se pedirá automáticamente la huella o biometría registrada en tu teléfono.'
              : 'Tu sesión está guardada en este teléfono. Si tienes huella registrada en el sistema, se usará automáticamente al abrir la app.'}
          </Text>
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
  sub: { fontSize: 13, color: PastelColors.textoSecundario, lineHeight: 19 },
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
  durazno: { backgroundColor: PastelColors.durazno, borderColor: PastelColors.duraznoBorde },
  rosa: { backgroundColor: PastelColors.rosa, borderColor: PastelColors.rosaBorde },
  btnTexto: { fontSize: 14, fontWeight: '900', color: PastelColors.textoPrincipal },
});