import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { PastelColors } from '@/shared/theme/pastelColors';

export default function LoginScreen() {
  const {
    iniciarSesion,
    iniciarConHuella,
    tieneHuellaVinculada,
    usuarioVinculadoNombre,
    abrirAjustesSeguridad,
  } = useAuth();

  const [identificador, setIdentificador] = useState('');
  const [password, setPassword] = useState('');
  const [enviando, setEnviando] = useState(false);

  const manejarLogin = async () => {
    try {
      setEnviando(true);
      await iniciarSesion(identificador, password);
    } catch (error: any) {
      Alert.alert('No se pudo ingresar', error?.message || 'Verifica tus datos.');
    } finally {
      setEnviando(false);
    }
  };

  const manejarHuella = async () => {
    try {
      setEnviando(true);
      await iniciarConHuella();
    } catch (error: any) {
      if (error?.message === 'NO_ENROLADO') {
        Alert.alert(
          'Huella no configurada',
          'No tienes ninguna huella registrada en este teléfono. ¿Deseas abrir Ajustes de Seguridad?',
          [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Ir a Ajustes', onPress: () => abrirAjustesSeguridad() },
          ]
        );
        return;
      }
      Alert.alert('Ingreso con huella', error?.message || 'No se pudo verificar la huella.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <View style={styles.emblema}>
              <Text style={styles.emoji}>🏘️</Text>
            </View>
            <Text style={styles.titulo}>QUITaronLUZ · Quito</Text>
            <Text style={styles.subtitulo}>
              Ingresa con tu cuenta vecinal para alertar, chatear y mapear tu sector.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Correo o usuario vecinal</Text>
            <TextInput
              style={styles.input}
              placeholder="vecino@quito.ec o @usuario"
              placeholderTextColor="#8B8D98"
              autoCapitalize="none"
              value={identificador}
              onChangeText={setIdentificador}
            />

            <Text style={styles.label}>Contraseña</Text>
            <TextInput
              style={styles.input}
              placeholder="Mínimo 8 caracteres"
              placeholderTextColor="#8B8D98"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.btnPrincipal, enviando && { opacity: 0.6 }]}
              disabled={enviando}
              onPress={manejarLogin}
            >
              {enviando ? (
                <ActivityIndicator color={PastelColors.textoPrincipal} />
              ) : (
                <Text style={styles.btnPrincipalTexto}>🔐 Iniciar Sesión</Text>
              )}
            </TouchableOpacity>

            {tieneHuellaVinculada && (
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.btnHuella}
                disabled={enviando}
                onPress={manejarHuella}
              >
                <Text style={styles.btnHuellaTexto}>
                  👆 Ingresar con Huella{usuarioVinculadoNombre ? ` (@${usuarioVinculadoNombre})` : ''}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.linkRegistro}
            onPress={() => router.replace('/registro' as any)}
          >
            <Text style={styles.linkTexto}>
              ¿Aún no tienes cuenta? <Text style={styles.linkNegrita}>Regístrate aquí</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: PastelColors.fondo },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 22, gap: 18 },
  header: { alignItems: 'center', gap: 8 },
  emblema: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: PastelColors.durazno,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: PastelColors.duraznoBorde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 32 },
  titulo: { fontSize: 22, fontWeight: '900', color: PastelColors.textoPrincipal },
  subtitulo: {
    fontSize: 13,
    color: PastelColors.textoSecundario,
    textAlign: 'center',
    lineHeight: 19,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: PastelColors.lavandaBorde,
    gap: 10,
  },
  label: { fontSize: 13, fontWeight: '800', color: PastelColors.textoPrincipal },
  input: {
    backgroundColor: PastelColors.fondo,
    borderWidth: 1.5,
    borderColor: PastelColors.lavandaBorde,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: PastelColors.textoPrincipal,
  },
  btnPrincipal: {
    marginTop: 6,
    backgroundColor: PastelColors.menta,
    borderColor: PastelColors.mentaBorde,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnPrincipalTexto: { fontSize: 15, fontWeight: '900', color: PastelColors.textoPrincipal },
  btnHuella: {
    backgroundColor: PastelColors.lavanda,
    borderColor: PastelColors.lavandaBorde,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRadius: 16,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnHuellaTexto: { fontSize: 14, fontWeight: '800', color: PastelColors.textoPrincipal },
  linkRegistro: { alignItems: 'center', paddingVertical: 8 },
  linkTexto: { fontSize: 13.5, color: PastelColors.textoSecundario },
  linkNegrita: { fontWeight: '900', color: PastelColors.textoPrincipal },
});