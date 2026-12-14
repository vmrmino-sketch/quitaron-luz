import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PastelColors } from '@/shared/theme/pastelColors';

const ZONAS_QUITO = [
  { id: '1', nombre: 'Solanda (Sur)', sector: 'Sector 1 al 4 · Subestación El Recreo', color: PastelColors.menta, borde: PastelColors.mentaBorde },
  { id: '2', nombre: 'Centro Histórico', sector: 'La Ronda · Plaza Grande · San Roque', color: PastelColors.durazno, borde: PastelColors.duraznoBorde },
  { id: '3', nombre: 'La Carolina (Norte)', sector: 'Iñaquito · República del Salvador · Shyris', color: PastelColors.lavanda, borde: PastelColors.lavandaBorde },
];

export default function ZonasScreen() {
  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.titulo}>📍 Zonas Monitoreadas en Quito</Text>
        <Text style={styles.subtitulo}>
          Sectores con consenso vecinal activo (3/3 votos) y salas de chat independientes.
        </Text>

        {ZONAS_QUITO.map((z) => (
          <View
            key={z.id}
            style={[styles.card, { backgroundColor: z.color, borderColor: z.borde }]}
          >
            <Text style={styles.cardTitulo}>{z.nombre}</Text>
            <Text style={styles.cardSub}>{z.sector}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: PastelColors.fondo },
  content: { padding: 20, gap: 14 },
  titulo: { fontSize: 20, fontWeight: '900', color: PastelColors.textoPrincipal },
  subtitulo: { fontSize: 13, color: PastelColors.textoSecundario, lineHeight: 19 },
  card: {
    padding: 16,
    borderRadius: 18,
    borderWidth: 2,
    borderBottomWidth: 4,
    gap: 4,
  },
  cardTitulo: { fontSize: 16, fontWeight: '800', color: PastelColors.textoPrincipal },
  cardSub: { fontSize: 12.5, color: PastelColors.textoSecundario },
});