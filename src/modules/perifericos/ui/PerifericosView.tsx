import { CameraView } from 'expo-camera';
import {
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { usePerifericos } from '../hooks/usePerifericos';

export function PerifericosView() {
  const {
    permisoCamara,
    pedirPermisoCamara,
    zoom,
    lenteActiva,
    cambiarLente,
    modoEscaner,
    alternarEscaner,
    manejarEscaneo,
    codigoDetectado,
    foto,
    capturarFoto,
    ubicacion,
    errorGps,
    solicitarGps,
    gyro,
    sacudidas,
    bateria,
    titulo,
    setTitulo,
    descripcion,
    setDescripcion,
    enviando,
    guardarReporte,
    ultimoReporteCreado,
    eliminando,
    eliminarReporteCreado,
    compartir,
  } = usePerifericos();

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <Text style={styles.titulo}>Periféricos y Reporte en Vivo</Text>

      {/* CÁMARA Y ESCÁNER QR */}
      <View style={styles.card}>
        <Text style={styles.subtitulo}>Cámara ({lenteActiva}) y Escáner QR / Barras</Text>
        {!permisoCamara?.granted ? (
          <View>
            <Text style={styles.texto}>
              Se requiere permiso de cámara para evidencias y escaneo QR.
            </Text>
            <TouchableOpacity
              style={styles.boton}
              onPress={() =>
                permisoCamara?.canAskAgain !== false
                  ? void pedirPermisoCamara()
                  : void Linking.openSettings()
              }
            >
              <Text style={styles.botonTexto}>
                {permisoCamara?.canAskAgain === false ? 'Abrir Ajustes' : 'Permitir Cámara'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <CameraView
              style={styles.camara}
              facing="back"
              zoom={zoom}
              barcodeScannerSettings={{ barcodeTypes: ['qr', 'ean13', 'ean8', 'code128'] }}
              onBarcodeScanned={modoEscaner ? manejarEscaneo : undefined}
            />
            <View style={styles.fila}>
              {(['0.6x', '1x', '2x'] as const).map((l) => (
                <TouchableOpacity
                  key={l}
                  style={[styles.chip, lenteActiva === l && styles.chipActivo]}
                  onPress={() => cambiarLente(l)}
                >
                  <Text style={styles.chipTexto}>
                    {l === '0.6x' ? 'Macro 0.6x' : l === '1x' ? 'Stand 1x' : 'Gran 2x'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.fila}>
              <TouchableOpacity style={styles.botonSec} onPress={() => void capturarFoto('camara')}>
                <Text style={styles.botonSecTexto}>Tomar Foto</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.botonSec} onPress={() => void capturarFoto('galeria')}>
                <Text style={styles.botonSecTexto}>Galería</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.botonSec, modoEscaner && { backgroundColor: '#eab308' }]}
                onPress={alternarEscaner}
              >
                <Text style={styles.botonSecTexto}>{modoEscaner ? 'Escaneando...' : 'Leer QR'}</Text>
              </TouchableOpacity>
            </View>

            {codigoDetectado && <Text style={styles.ok}>{codigoDetectado}</Text>}
            {foto && <Image source={{ uri: foto.uri }} style={styles.preview} />}
          </>
        )}
      </View>

      {/* GPS + ALTURA */}
      <View style={styles.card}>
        <Text style={styles.subtitulo}>GPS y Altura</Text>
        <TouchableOpacity style={styles.boton} onPress={() => void solicitarGps()}>
          <Text style={styles.botonTexto}>Obtener GPS y Altura</Text>
        </TouchableOpacity>
        {errorGps && (
          <View style={{ marginTop: 8 }}>
            <Text style={styles.error}>{errorGps.msg}</Text>
            {errorGps.bloqueado && (
              <TouchableOpacity style={styles.botonSec} onPress={() => void Linking.openSettings()}>
                <Text style={styles.botonSecTexto}>Abrir Ajustes</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        {ubicacion && (
          <View style={{ marginTop: 8 }}>
            <Text style={styles.dato}>Latitud: {ubicacion.latitud.toFixed(6)}</Text>
            <Text style={styles.dato}>Longitud: {ubicacion.longitud.toFixed(6)}</Text>
            <Text style={styles.dato}>
              Altura: {ubicacion.altitud != null ? `${ubicacion.altitud.toFixed(1)} m` : 'No disponible'}
            </Text>
          </View>
        )}
      </View>

      {/* SENSORES Y BATERÍA */}
      <View style={styles.card}>
        <Text style={styles.subtitulo}>Sensores y Batería</Text>
        <Text style={styles.dato}>
          Giroscopio: X:{gyro.x.toFixed(2)} | Y:{gyro.y.toFixed(2)} | Z:{gyro.z.toFixed(2)}
        </Text>
        <Text style={styles.dato}>Sacudidas detectadas (Acelerómetro): {sacudidas}</Text>
        <Text style={styles.dato}>
          Batería: {bateria ? `${bateria.nivel}% (${bateria.estado})` : 'Leyendo...'}
        </Text>
      </View>

      {/* FORMULARIO REAL */}
      <View style={styles.card}>
        <Text style={styles.subtitulo}>Enviar Reporte Real a Supabase</Text>
        <TextInput
          style={styles.input}
          placeholder="Título / Sector del corte"
          placeholderTextColor="#94a3b8"
          value={titulo}
          onChangeText={setTitulo}
        />
        <TextInput
          style={[styles.input, { height: 70 }]}
          placeholder="Descripción de lo ocurrido..."
          placeholderTextColor="#94a3b8"
          multiline
          value={descripcion}
          onChangeText={setDescripcion}
        />
        <TouchableOpacity
          style={styles.boton}
          disabled={enviando}
          onPress={() => void guardarReporte()}
        >
          <Text style={styles.botonTexto}>
            {enviando ? 'Guardando...' : 'Guardar con Huella + Notificación'}
          </Text>
        </TouchableOpacity>

        {ultimoReporteCreado && (
          <TouchableOpacity
            style={styles.botonEliminar}
            disabled={eliminando}
            onPress={() => void eliminarReporteCreado()}
          >
            <Text style={styles.botonEliminarTexto}>
              {eliminando
                ? 'Eliminando...'
                : `🗑️ Eliminar Reporte "${ultimoReporteCreado.titulo}" en Tiempo Real`}
            </Text>
          </TouchableOpacity>
        )}

        {ubicacion && titulo.trim() !== '' && (
          <TouchableOpacity style={[styles.botonSec, { marginTop: 8 }]} onPress={compartir}>
            <Text style={styles.botonSecTexto}>Compartir Ubicación</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 16 },
  titulo: { fontSize: 22, fontWeight: 'bold', color: '#f8fafc', marginTop: 28, marginBottom: 14 },
  card: { backgroundColor: '#1e293b', borderRadius: 12, padding: 14, marginBottom: 14 },
  subtitulo: { fontSize: 16, fontWeight: 'bold', color: '#38bdf8', marginBottom: 8 },
  camara: { width: '100%', height: 210, borderRadius: 10, overflow: 'hidden' },
  fila: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, gap: 6 },
  chip: { flex: 1, paddingVertical: 8, borderRadius: 20, backgroundColor: '#334155', alignItems: 'center' },
  chipActivo: { backgroundColor: '#0284c7' },
  chipTexto: { color: '#fff', fontSize: 12, fontWeight: '600' },
  boton: { backgroundColor: '#22c55e', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 6 },
  botonTexto: { color: '#0f172a', fontWeight: 'bold' },
  botonEliminar: {
    backgroundColor: '#ef4444',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  botonEliminarTexto: { color: '#ffffff', fontWeight: 'bold', fontSize: 13 },
  botonSec: { flex: 1, backgroundColor: '#334155', padding: 10, borderRadius: 8, alignItems: 'center' },
  botonSecTexto: { color: '#f8fafc', fontWeight: '600', fontSize: 12 },
  preview: { width: '100%', height: 130, borderRadius: 8, marginTop: 10 },
  dato: { color: '#e2e8f0', fontSize: 13, marginBottom: 4 },
  texto: { color: '#cbd5e1', marginBottom: 8 },
  ok: { color: '#4ade80', fontWeight: 'bold', marginTop: 8 },
  error: { color: '#f87171', marginBottom: 6 },
  input: {
    backgroundColor: '#0f172a',
    color: '#f8fafc',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
});