import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Notifications from 'expo-notifications';
import * as Haptics from 'expo-haptics';
import { Platform, Share } from 'react-native';
import { ErrorPeriferico, type FotoElegida, type PuntoGps } from '../contratos';
import { validarFoto } from '../logica/perifericosLogica';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const perifericosService = {
  // GPS + Altura con manejo de 3 estados (concedido, denegado, bloqueado)
  async obtenerUbicacion(): Promise<PuntoGps> {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) {
      if (!perm.canAskAgain) {
        throw new ErrorPeriferico(
          'El permiso de ubicación está bloqueado. Actívalo en los Ajustes del teléfono.',
          true
        );
      }
      throw new ErrorPeriferico('Necesitamos el permiso de ubicación para detectar tu sector.');
    }
    try {
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      return {
        latitud: pos.coords.latitude,
        longitud: pos.coords.longitude,
        altitud: pos.coords.altitude,
      };
    } catch {
      throw new ErrorPeriferico('No se pudo leer el GPS. Verifica que la ubicación esté encendida.');
    }
  },

  // Cámara o Galería con validación
  async elegirFoto(origen: 'camara' | 'galeria'): Promise<FotoElegida | null> {
    if (origen === 'camara') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        throw new ErrorPeriferico(
          perm.canAskAgain
            ? 'Necesitamos el permiso de cámara para tomar la foto.'
            : 'Permiso de cámara bloqueado. Actívalo en los Ajustes del teléfono.',
          !perm.canAskAgain
        );
      }
    }

    const opciones: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'],
      quality: 0.7,
      allowsEditing: true,
    };

    const res =
      origen === 'camara'
        ? await ImagePicker.launchCameraAsync(opciones)
        : await ImagePicker.launchImageLibraryAsync(opciones);

    if (res.canceled || res.assets.length === 0) return null;
    const asset = res.assets[0];
    const foto: FotoElegida = {
      uri: asset.uri,
      nombre: asset.fileName ?? 'evidencia.jpg',
      tipo: asset.mimeType ?? 'image/jpeg',
      bytes: asset.fileSize,
    };

    const error = validarFoto(foto);
    if (error) throw new ErrorPeriferico(error);
    return foto;
  },

  // Biometría (huella o rostro)
  async autenticarBiometria(motivo: string): Promise<'autenticado' | 'rechazado' | 'omitido'> {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    const enrolado = await LocalAuthentication.isEnrolledAsync();
    if (!compatible || !enrolado) return 'omitido';

    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: motivo,
      cancelLabel: 'Cancelar',
    });
    return res.success ? 'autenticado' : 'rechazado';
  },

  // Notificación local inmediata
  async notificarLocal(titulo: string, cuerpo: string): Promise<void> {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('general', {
        name: 'Avisos Quitaron Luz',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    const actual = await Notifications.getPermissionsAsync();
    const concedido = actual.granted || (await Notifications.requestPermissionsAsync()).granted;
    if (!concedido) return;

    await Notifications.scheduleNotificationAsync({
      content: { title: titulo, body: cuerpo },
      trigger: null,
    });
  },

  // Vibración háptica
  async vibrarExito(): Promise<void> {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}
  },

  // Compartir reporte con enlace a Google Maps
  async compartirReporte(titulo: string, descripcion: string, lat: number, lon: number): Promise<void> {
    await Share.share({
      title: titulo,
      message: `${titulo}\n${descripcion}\nUbicación: https://www.google.com/maps?q=${lat},${lon}`,
    });
  },
};