import { useAuth } from '@/modules/auth/hooks/useAuth';
import { PastelColors } from '@/shared/theme/pastelColors';
import { router } from 'expo-router';
import { useState } from 'react';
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

const BARRIOS = ['Solanda', 'Centro Histórico', 'La Carolina'];

export default function RegistroScreen() {
  const { registrarCuenta } = useAuth();
  const [nombre, setNombre] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [sectorPrincipal, setSectorPrincipal] = useState('Solanda');
  const [password, setPassword] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [enviando, setEnviando] = useState(false);

  const manejarRegistro = async () => {
    if (password !== confirmar) {
      Alert.alert('Revisa los datos', 'Las contraseñas no coinciden.');
      return;
    }

    try {
      setEnviando(true);
      await (registrarCuenta as any)({
        nombre,
        username,
        email,
        sector_principal: sectorPrincipal,
        password,
      });
      router.replace('/');
    } catch (error: any) {
      Alert.alert('Revisa los datos', error?.message || 'No se pudo completar el registro.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            <Text style={styles.label}>Nombre completo</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej. Víctor Miño"
              placeholderTextColor="#8B8D98"
              value={nombre}
              onChangeText={setNombre}
            />

            <Text style={styles.label}>Usuario vecinal</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej. victor_quito"
              placeholderTextColor="#8B8D98"
              autoCapitalize="none"
              value={username}
              onChangeText={setUsername}
            />

            <Text style={styles.label}>Correo electrónico</Text>
            <TextInput
              style={styles.input}
              placeholder="vecino@quito.ec"
              placeholderTextColor="#8B8D98"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />

            <Text style={styles.label}>Sector en Quito</Text>
            <View style={styles.barriosRow}>
              {BARRIOS.map((b) => {
                const activo = sectorPrincipal === b;
                return (
                  <TouchableOpacity
                    key={b}
                    style={[styles.chip, activo && styles.chipActivo]}
                    onPress={() => setSectorPrincipal(b)}
                  >
                    <Text style={styles.chipTexto}>{b}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Contraseña</Text>
            <TextInput
              style={styles.input}
              placeholder="Mínimo 8 caracteres (no solo números)"
              placeholderTextColor="#8B8D98"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <Text style={styles.label}>Confirmar contraseña</Text>
            <TextInput
              style={styles.input}
              placeholder="Repite tu contraseña"
              placeholderTextColor="#8B8D98"
              secureTextEntry
              value={confirmar}
              onChangeText={setConfirmar}
            />

            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.btnCrear, enviando && { opacity: 0.6 }]}
              disabled={enviando}
              onPress={manejarRegistro}
            >
              {enviando ? (
                <ActivityIndicator color={PastelColors.textoPrincipal} />
              ) : (
                <Text style={styles.btnCrearTexto}>✅ Crear Cuenta Vecinal</Text>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.linkVolver}
            onPress={() => router.replace('/')}
          >
            <Text style={styles.linkTexto}>← Volver a Iniciar Sesión</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: PastelColors.fondo },
  scroll: { flexGrow: 1, padding: 20, gap: 14 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: PastelColors.lavandaBorde,
    gap: 8,
  },
  label: { fontSize: 13, fontWeight: '800', color: PastelColors.textoPrincipal, marginTop: 4 },
  input: {
    backgroundColor: PastelColors.fondo,
    borderWidth: 1.5,
    borderColor: PastelColors.lavandaBorde,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: PastelColors.textoPrincipal,
  },
  barriosRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 2 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: PastelColors.lavandaBorde,
    backgroundColor: PastelColors.fondo,
  },
  chipActivo: {
    backgroundColor: PastelColors.durazno,
    borderColor: PastelColors.duraznoBorde,
  },
  chipTexto: { fontSize: 12.5, fontWeight: '700', color: PastelColors.textoPrincipal },
  btnCrear: {
    marginTop: 10,
    backgroundColor: PastelColors.menta,
    borderColor: PastelColors.mentaBorde,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnCrearTexto: { fontSize: 15, fontWeight: '900', color: PastelColors.textoPrincipal },
  linkVolver: { alignItems: 'center', paddingVertical: 6 },
  linkTexto: { fontSize: 13.5, fontWeight: '700', color: PastelColors.textoSecundario },
});