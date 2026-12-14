import { router } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import LoginScreen from '@/modules/auth/ui/LoginScreen';
import { PastelColors } from '@/shared/theme/pastelColors';

export default function IndexScreen() {
  const { cargando, usuario, cerrarSesion } = useAuth();

  if (cargando) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={PastelColors.textoPrincipal} />
      </View>
    );
  }

  if (!usuario) {
    return <LoginScreen />;
  }

  const confirmarSalida = () => {
    Alert.alert('Cerrar sesión', '¿Deseas salir de tu cuenta vecinal?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cerrar Sesión',
        style: 'destructive',
        onPress: async () => {
          await cerrarSesion();
          router.replace('/');
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroSection}>
          <View style={styles.emblemaPastel}>
            <Text style={styles.emblemaEmoji}>🏘️</Text>
          </View>

          <View style={styles.logoCapsula}>
            <Text style={styles.logoParteOscura}>QUITaron</Text>
            <View style={styles.logoLuzPill}>
              <Text style={styles.logoParteLuz}>⚡LUZ</Text>
            </View>
          </View>

          <View style={styles.lemaCard}>
            <Text style={styles.title}>
              Bienvenidos A{' '}
              <Text style={styles.palabraAlertar}>ALERTAR</Text>,{' '}
              <Text style={styles.palabraChatear}>CHATear</Text> y{' '}
              <Text style={styles.palabraMapear}>MAPear</Text> en tu barrio
            </Text>
          </View>

          <View style={styles.badgePastel}>
            <Text style={styles.badgeTexto}>
              Hola, @{usuario.username || 'vecino'} · Solanda · Centro · Carolina
            </Text>
          </View>
        </View>

        <View style={styles.centroBotones}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.botonPastel, styles.menta]}
            onPress={() => router.push('/mapa')}
          >
            <Text style={styles.iconoBtn}>🗺️</Text>
            <View style={styles.textoWrap}>
              <Text style={styles.btnTitulo}>Mapa y Consenso 3/3</Text>
              <Text style={styles.btnSub}>Luz, agua y vías en los 3 barrios</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.botonPastel, styles.durazno]}
            onPress={() => router.push('/reportar')}
          >
            <Text style={styles.iconoBtn}>⚡</Text>
            <View style={styles.textoWrap}>
              <Text style={styles.btnTitulo}>Reportar Corte</Text>
              <Text style={styles.btnSub}>Enviar alerta con GPS y foto</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.botonPastel, styles.lavanda]}
            onPress={() => router.push('/chat-barrio')}
          >
            <Text style={styles.iconoBtn}>💬</Text>
            <View style={styles.textoWrap}>
              <Text style={styles.btnTitulo}>Chat por Barrio</Text>
              <Text style={styles.btnSub}>Salas independientes por sector</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.botonPastel, styles.rosa]}
            onPress={() => router.push('/perifericos' as any)}
          >
            <Text style={styles.iconoBtn}>📡</Text>
            <View style={styles.textoWrap}>
              <Text style={styles.btnTitulo}>Sensores, Cámara y QR</Text>
              <Text style={styles.btnSub}>GPS en tiempo real, escáner y huella</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.botonPastel, styles.blanco]}
            onPress={() => router.push('/perfil')}
          >
            <Text style={styles.iconoBtn}>🪪</Text>
            <View style={styles.textoWrap}>
              <Text style={styles.btnTitulo}>Mi Perfil, Permisos y Huella</Text>
              <Text style={styles.btnSub}>Activar huella dactilar y permisos del teléfono</Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.gridSecundario}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.miniCard, styles.lavanda]}
            onPress={() => router.push('/juegos')}
          >
            <Text style={styles.miniEmoji}>🎮</Text>
            <Text style={styles.miniTitulo}>Juegos</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.miniCard, styles.menta]}
            onPress={() => router.push('/eventos')}
          >
            <Text style={styles.miniEmoji}>📅</Text>
            <Text style={styles.miniTitulo}>Eventos</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.miniCard, styles.durazno]}
            onPress={() => router.push('/emprende')}
          >
            <Text style={styles.miniEmoji}>🛍️</Text>
            <Text style={styles.miniTitulo}>Emprende</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.miniCard, styles.rosa]}
            onPress={() => router.push('/zonas')}
          >
            <Text style={styles.miniEmoji}>📍</Text>
            <Text style={styles.miniTitulo}>Zonas</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.btnCerrarSesion}
          onPress={confirmarSalida}
        >
          <Text style={styles.btnCerrarTexto}>🚪 Cerrar Sesión</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: PastelColors.fondo,
  },
  container: {
    flex: 1,
    backgroundColor: PastelColors.fondo,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 18,
  },
  heroSection: {
    alignItems: 'center',
    gap: 10,
  },
  emblemaPastel: {
    width: 66,
    height: 66,
    borderRadius: 22,
    backgroundColor: PastelColors.durazno,
    borderWidth: 2,
    borderBottomWidth: 4.5,
    borderColor: PastelColors.duraznoBorde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emblemaEmoji: {
    fontSize: 32,
  },
  logoCapsula: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: PastelColors.lavandaBorde,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRadius: 999,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 4,
    gap: 6,
  },
  logoParteOscura: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 1.2,
    color: PastelColors.textoPrincipal,
  },
  logoLuzPill: {
    backgroundColor: PastelColors.durazno,
    borderColor: PastelColors.duraznoBorde,
    borderWidth: 1.5,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  logoParteLuz: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1.4,
    color: PastelColors.textoPrincipal,
  },
  lemaCard: {
    backgroundColor: '#FFFFFF',
    borderColor: PastelColors.lavandaBorde,
    borderWidth: 1.5,
    borderBottomWidth: 3.5,
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 12,
    width: '100%',
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'center',
    color: PastelColors.textoPrincipal,
    lineHeight: 30,
  },
  palabraAlertar: {
    backgroundColor: PastelColors.durazno,
    fontWeight: '900',
  },
  palabraChatear: {
    backgroundColor: PastelColors.lavanda,
    fontWeight: '900',
  },
  palabraMapear: {
    backgroundColor: PastelColors.menta,
    fontWeight: '900',
  },
  badgePastel: {
    backgroundColor: PastelColors.rosa,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: PastelColors.rosaBorde,
  },
  badgeTexto: {
    fontSize: 12,
    color: PastelColors.textoPrincipal,
    fontWeight: '700',
    textAlign: 'center',
  },
  centroBotones: {
    width: '100%',
    gap: 11,
  },
  botonPastel: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 2,
    borderBottomWidth: 4,
    gap: 14,
  },
  menta: { backgroundColor: PastelColors.menta, borderColor: PastelColors.mentaBorde },
  lavanda: { backgroundColor: PastelColors.lavanda, borderColor: PastelColors.lavandaBorde },
  durazno: { backgroundColor: PastelColors.durazno, borderColor: PastelColors.duraznoBorde },
  rosa: { backgroundColor: PastelColors.rosa, borderColor: PastelColors.rosaBorde },
  blanco: { backgroundColor: '#FFFFFF', borderColor: PastelColors.lavandaBorde },
  textoWrap: { flex: 1 },
  btnTitulo: { fontSize: 16, fontWeight: '800', color: PastelColors.textoPrincipal },
  btnSub: { fontSize: 12, color: PastelColors.textoSecundario, marginTop: 2 },
  iconoBtn: { fontSize: 24 },
  gridSecundario: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  miniCard: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1.5,
    borderBottomWidth: 3.5,
    gap: 8,
  },
  miniEmoji: { fontSize: 18 },
  miniTitulo: { fontSize: 13.5, fontWeight: '800', color: PastelColors.textoPrincipal },
  btnCerrarSesion: {
    marginTop: 4,
    backgroundColor: PastelColors.rosa,
    borderColor: PastelColors.rosaBorde,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRadius: 16,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnCerrarTexto: {
    fontSize: 14.5,
    fontWeight: '900',
    color: PastelColors.textoPrincipal,
  },
});