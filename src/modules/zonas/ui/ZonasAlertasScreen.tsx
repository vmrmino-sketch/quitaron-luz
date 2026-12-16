import { PastelColors } from '@/shared/theme/pastelColors';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView as RNWebView } from 'react-native-webview';
import { useZonas, ZonaMonitoreada } from '../hooks/useZonas';

const WebView = RNWebView as any;
const PUNTOS_CARDINALES = ['Norte', 'Centro', 'Sur', 'Valles'];

function inferirPuntoCardinal(lat: number, lng: number): string {
  if (lng > -78.465) return 'Valles';
  if (lat > -0.205) return 'Norte';
  if (lat >= -0.238) return 'Centro';
  return 'Sur';
}

export function ZonasAlertasScreen() {
  const {
    zonas,
    zonaSeleccionada,
    setZonaSeleccionada,
    estadisticas,
    cargando,
    guardando,
    agregarZona,
  } = useZonas();

  const miniMapRef = useRef<any>(null);

  const [modalAgregarVisible, setModalAgregarVisible] = useState(false);
  const [nombreZona, setNombreZona] = useState('');
  const [sectorZona, setSectorZona] = useState('');
  const [puntoCardinal, setPuntoCardinal] = useState('Norte');
  const [coordsElegidas, setCoordsElegidas] = useState<{ lat: number; lng: number }>({
    lat: -0.1807,
    lng: -78.4846,
  });
  const [ubicando, setUbicando] = useState(false);
  const [ubicacionConfirmada, setUbicacionConfirmada] = useState(false);

  const moverPinEnMiniMapa = (lat: number, lng: number) => {
    setCoordsElegidas({ lat, lng });
    setUbicacionConfirmada(true);
    miniMapRef.current?.injectJavaScript(`
      if (window.fijarPinZona) {
        window.fijarPinZona(${lat}, ${lng});
      }
      true;
    `);
  };

  // Busca automáticamente por nombre en Quito (OpenStreetMap Nominatim)
  const buscarPorNombreEnQuito = async () => {
    const consulta = nombreZona.trim();
    if (!consulta) {
      Alert.alert('Escribe una zona', 'Ingresa primero el nombre del barrio o sector (ej. Cotocollao, Cumbayá, Chillogallo).');
      return;
    }

    setUbicando(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=1&q=${encodeURIComponent(
        `${consulta}, Quito, Ecuador`
      )}`;
      const resp = await fetch(url, {
        headers: { 'User-Agent': 'QUITaronLUZ-App/1.0' },
      });
      const resultados = await resp.json();

      if (!Array.isArray(resultados) || resultados.length === 0) {
        Alert.alert(
          'No encontrado por nombre',
          'Prueba tocando directamente el punto en el mapa de abajo.'
        );
        setUbicando(false);
        return;
      }

      const lugar = resultados[0];
      const lat = parseFloat(lugar.lat);
      const lng = parseFloat(lugar.lon);
      const addr = lugar.address || {};

      const nombreDetectado =
        addr.suburb ||
        addr.neighbourhood ||
        addr.village ||
        addr.town ||
        consulta;

      const referencias = [addr.road, addr.suburb, addr.city_district]
        .filter(Boolean)
        .slice(0, 3)
        .join(' • ');

      const cardinal = inferirPuntoCardinal(lat, lng);

      setNombreZona(nombreDetectado);
      if (referencias) setSectorZona(referencias);
      setPuntoCardinal(cardinal);
      moverPinEnMiniMapa(lat, lng);
    } catch {
      Alert.alert('Sin conexión', 'No se pudo buscar por nombre, pero puedes tocar el punto directamente en el mapa.');
    } finally {
      setUbicando(false);
    }
  };

  // Autocompleta nombre y sector cuando el usuario toca el mini-mapa
  const autocompletarDesdeToqueMapa = async (lat: number, lng: number) => {
    setCoordsElegidas({ lat, lng });
    setUbicacionConfirmada(true);
    const cardinal = inferirPuntoCardinal(lat, lng);
    setPuntoCardinal(cardinal);

    setUbicando(true);
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&lat=${lat}&lon=${lng}`;
      const resp = await fetch(url, {
        headers: { 'User-Agent': 'QUITaronLUZ-App/1.0' },
      });
      const data = await resp.json();
      const addr = data?.address || {};

      const barrioDetectado =
        addr.suburb ||
        addr.neighbourhood ||
        addr.quarter ||
        addr.village ||
        addr.town ||
        addr.road ||
        'Sector de Quito';

      const referencias = [addr.road, addr.suburb, addr.city_district]
        .filter(Boolean)
        .slice(0, 3)
        .join(' • ');

      setNombreZona(barrioDetectado);
      setSectorZona(referencias || `${cardinal} de Quito`);
    } catch {
      if (!nombreZona.trim()) {
        setNombreZona(`Sector ${cardinal}`);
      }
    } finally {
      setUbicando(false);
    }
  };

  const manejarMensajeMiniMapa = (event: any) => {
    try {
      const payload = JSON.parse(event.nativeEvent.data);
      if (payload.tipo === 'seleccion_zona_mapa') {
        autocompletarDesdeToqueMapa(payload.lat, payload.lng);
      }
    } catch {
      // Ignorar mensajes no JSON
    }
  };

  const resetearFormulario = () => {
    setNombreZona('');
    setSectorZona('');
    setPuntoCardinal('Norte');
    setCoordsElegidas({ lat: -0.1807, lng: -78.4846 });
    setUbicacionConfirmada(false);
  };

  const handleCrearZona = async () => {
    const { error } = await agregarZona({
      nombre: nombreZona,
      sector: sectorZona || `${puntoCardinal} de Quito`,
      puntoCardinal,
      latitud: coordsElegidas.lat,
      longitud: coordsElegidas.lng,
    });

    if (error) {
      Alert.alert('No se pudo agregar', error.message);
      return;
    }

    resetearFormulario();
    setModalAgregarVisible(false);
    Alert.alert('✅ Zona agregada', 'El nuevo sector ya está disponible en el mapa y el chat vecinal.');
  };

  const abrirZonaEnMapa = (zona: ZonaMonitoreada) => {
    setZonaSeleccionada(null);
    router.push({
      pathname: '/mapa',
      params: {
        zonaId: String(zona.id),
        sector: zona.nombre,
        lat: String(zona.latitud),
        lng: String(zona.longitud),
      },
    } as any);
  };

  const abrirZonaEnChat = (zona: ZonaMonitoreada) => {
    setZonaSeleccionada(null);
    router.push({
      pathname: '/chat-barrio',
      params: {
        zonaId: String(zona.id),
        sector: zona.nombre,
      },
    } as any);
  };

  const htmlMiniMapaQuito = useMemo(() => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=yes" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          html, body, #map { width: 100%; height: 100%; background: #ECEEF2; }
          .leaflet-control-attribution { display: none !important; }
          .pin-zona {
            width: 34px;
            height: 34px;
            border-radius: 50% 50% 50% 10%;
            transform: rotate(-45deg);
            background: #E2ECE7;
            border: 3px solid #2E7D5B;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 4px 10px rgba(0,0,0,0.28);
          }
          .pin-zona span {
            transform: rotate(45deg);
            font-size: 16px;
          }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          const map = L.map('map', { zoomControl: true, attributionControl: false }).setView([-0.1807, -78.4846], 12);
          L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);

          let pin = null;
          const iconoPin = L.divIcon({
            className: '',
            html: '<div class="pin-zona"><span>📍</span></div>',
            iconSize: [34, 34],
            iconAnchor: [17, 34]
          });

          window.fijarPinZona = function(lat, lng) {
            if (pin) map.removeLayer(pin);
            pin = L.marker([lat, lng], { icon: iconoPin }).addTo(map);
            map.flyTo([lat, lng], 15, { duration: 0.6 });
          };

          map.on('click', function(e) {
            window.fijarPinZona(e.latlng.lat, e.latlng.lng);
            window.ReactNativeWebView.postMessage(JSON.stringify({
              tipo: 'seleccion_zona_mapa',
              lat: e.latlng.lat,
              lng: e.latlng.lng
            }));
          });
        </script>
      </body>
      </html>
    `;
  }, []);

  const statsActiva = zonaSeleccionada
    ? estadisticas[zonaSeleccionada.id] || {
        reportesActivos: 0,
        reportesResueltos: 0,
        mensajesChat: 0,
      }
    : null;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.headerBox}>
          <Text style={styles.titulo}>📍 Zonas Monitoreadas en Quito</Text>
          <Text style={styles.subtitulo}>
            Sectores con consenso vecinal activo (3/3 votos) y salas de chat independientes. Toca una zona para ver su detalle o agrega una nueva.
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.btnAgregarZona}
          onPress={() => {
            resetearFormulario();
            setModalAgregarVisible(true);
          }}
        >
          <Text style={styles.btnAgregarZonaTexto}>✨ + Agregar Nueva Zona en Quito</Text>
        </TouchableOpacity>

        {cargando ? (
          <ActivityIndicator size="large" color={PastelColors.textoPrincipal} style={{ marginVertical: 24 }} />
        ) : (
          <View style={styles.listaZonas}>
            {zonas.map((zona) => {
              const stats = estadisticas[zona.id] || {
                reportesActivos: 0,
                reportesResueltos: 0,
                mensajesChat: 0,
              };

              return (
                <TouchableOpacity
                  key={zona.id}
                  activeOpacity={0.85}
                  onPress={() => setZonaSeleccionada(zona)}
                  style={[
                    styles.cardZona,
                    {
                      backgroundColor: zona.colorPastel,
                      borderColor: zona.bordePastel,
                    },
                  ]}
                >
                  <View style={styles.filaSuperiorCard}>
                    <Text style={styles.nombreZona}>{zona.nombre}</Text>
                    <View style={styles.badgeRadio}>
                      <Text style={styles.badgeRadioTexto}>🧭 {zona.puntoCardinal}</Text>
                    </View>
                  </View>

                  <Text style={styles.sectorZona}>{zona.sector}</Text>

                  <View style={styles.filaMetricas}>
                    <View style={styles.pillMetrica}>
                      <Text style={styles.pillMetricaTexto}>⚡ {stats.reportesActivos} activas</Text>
                    </View>
                    <View style={styles.pillMetrica}>
                      <Text style={styles.pillMetricaTexto}>✅ {stats.reportesResueltos} resueltas</Text>
                    </View>
                    <View style={styles.pillMetrica}>
                      <Text style={styles.pillMetricaTexto}>💬 {stats.mensajesChat} msgs</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Modal de Detalle de la Zona */}
      <Modal
        visible={Boolean(zonaSeleccionada)}
        transparent
        animationType="fade"
        onRequestClose={() => setZonaSeleccionada(null)}
      >
        <View style={styles.modalBackdrop}>
          {zonaSeleccionada && statsActiva && (
            <View style={[styles.modalCard, { borderColor: zonaSeleccionada.bordePastel }]}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitulo}>📍 {zonaSeleccionada.nombre}</Text>
                <TouchableOpacity onPress={() => setZonaSeleccionada(null)}>
                  <Text style={styles.btnCerrarModal}>✕</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.modalSubtitulo}>{zonaSeleccionada.sector}</Text>

              <View style={styles.cajaDetalle}>
                <Text style={styles.detalleLinea}>
                  🧭 Sector cardinal: {zonaSeleccionada.puntoCardinal} de Quito
                </Text>
                <Text style={styles.detalleLinea}>
                  ⚡ Alertas activas: {statsActiva.reportesActivos} • Resueltas: {statsActiva.reportesResueltos}
                </Text>
                <Text style={styles.detalleLinea}>
                  💬 Mensajes en chat vecinal: {statsActiva.mensajesChat}
                </Text>
              </View>

              <View style={styles.modalBotones}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.btnIrMapa}
                  onPress={() => abrirZonaEnMapa(zonaSeleccionada)}
                >
                  <Text style={styles.btnAccionTexto}>🗺️ Ver en Mapa</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.btnIrChat}
                  onPress={() => abrirZonaEnChat(zonaSeleccionada)}
                >
                  <Text style={styles.btnAccionTexto}>💬 Ir al Chat</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>

      {/* Modal para Agregar Nueva Zona (Por nombre o tocando el mapa) */}
      <Modal
        visible={modalAgregarVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalAgregarVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitulo}>✨ Nueva Zona en Quito</Text>
              <TouchableOpacity onPress={() => setModalAgregarVisible(false)}>
                <Text style={styles.btnCerrarModal}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>1. Escribe el barrio o tócalo en el mapa</Text>
            <View style={styles.filaBuscador}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Ej: Cotocollao, Cumbayá, Chillogallo..."
                placeholderTextColor="#7B8394"
                value={nombreZona}
                onChangeText={setNombreZona}
                onSubmitEditing={buscarPorNombreEnQuito}
              />
              <TouchableOpacity
                activeOpacity={0.85}
                disabled={ubicando}
                style={styles.btnUbicar}
                onPress={buscarPorNombreEnQuito}
              >
                <Text style={styles.btnUbicarTexto}>{ubicando ? '...' : '🔍 Ubicar'}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.miniMapaContenedor}>
              <WebView
                ref={miniMapRef}
                originWhitelist={['*']}
                source={{ html: htmlMiniMapaQuito }}
                style={{ flex: 1 }}
                scrollEnabled={false}
                nestedScrollEnabled={true}
                onMessage={manejarMensajeMiniMapa}
              />
            </View>

            <Text style={styles.ayudaMapa}>
              {ubicando
                ? '⏳ Detectando sector y referencias...'
                : ubicacionConfirmada
                ? '✅ Ubicación fijada en Quito automáticamente'
                : '👆 Toca cualquier punto en el mapa de Quito para llenar todo solo'}
            </Text>

            <Text style={styles.inputLabel}>2. Referencias del sector (autocompletado)</Text>
            <TextInput
              style={styles.input}
              placeholder="Calles o referencias principales"
              placeholderTextColor="#7B8394"
              value={sectorZona}
              onChangeText={setSectorZona}
            />

            <Text style={styles.inputLabel}>3. Punto cardinal</Text>
            <View style={styles.filaCardinales}>
              {PUNTOS_CARDINALES.map((pc) => {
                const activo = puntoCardinal === pc;
                return (
                  <TouchableOpacity
                    key={pc}
                    activeOpacity={0.85}
                    onPress={() => setPuntoCardinal(pc)}
                    style={[styles.chipCardinal, activo && styles.chipCardinalActivo]}
                  >
                    <Text style={styles.chipCardinalTexto}>{pc}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalBotones}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.btnCancelar}
                onPress={() => setModalAgregarVisible(false)}
              >
                <Text style={styles.btnAccionTexto}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                disabled={guardando || ubicando}
                style={styles.btnGuardar}
                onPress={handleCrearZona}
              >
                <Text style={styles.btnAccionTexto}>
                  {guardando ? 'Guardando...' : '💾 Crear Zona'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: PastelColors.fondo },
  scrollContent: { padding: 18, paddingBottom: 36, gap: 16 },
  headerBox: { gap: 6 },
  titulo: { fontSize: 18, fontWeight: '900', color: PastelColors.textoPrincipal },
  subtitulo: { fontSize: 12.5, lineHeight: 18, color: PastelColors.textoSecundario },
  btnAgregarZona: {
    backgroundColor: PastelColors.menta,
    borderColor: PastelColors.mentaBorde,
    borderWidth: 1.8,
    borderBottomWidth: 4.5,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  btnAgregarZonaTexto: { fontSize: 14, fontWeight: '900', color: PastelColors.textoPrincipal },
  listaZonas: { gap: 14 },
  cardZona: {
    borderWidth: 1.8,
    borderBottomWidth: 4.5,
    borderRadius: 22,
    padding: 16,
    gap: 8,
  },
  filaSuperiorCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  nombreZona: { fontSize: 16.5, fontWeight: '900', color: PastelColors.textoPrincipal },
  badgeRadio: {
    backgroundColor: 'rgba(255,255,255,0.75)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeRadioTexto: { fontSize: 11, fontWeight: '800', color: PastelColors.textoPrincipal },
  sectorZona: { fontSize: 13, color: PastelColors.textoSecundario, fontWeight: '600' },
  filaMetricas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  pillMetrica: {
    backgroundColor: 'rgba(255,255,255,0.82)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  pillMetricaTexto: { fontSize: 11.5, fontWeight: '800', color: PastelColors.textoPrincipal },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(24, 26, 31, 0.45)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    backgroundColor: PastelColors.tarjeta,
    borderRadius: 24,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: PastelColors.lavandaBorde,
    padding: 16,
    gap: 9,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitulo: { fontSize: 16.5, fontWeight: '900', color: PastelColors.textoPrincipal },
  btnCerrarModal: { fontSize: 16, fontWeight: '900', color: PastelColors.textoSecundario, padding: 4 },
  modalSubtitulo: { fontSize: 13, fontWeight: '700', color: PastelColors.textoSecundario },
  cajaDetalle: {
    backgroundColor: PastelColors.fondo,
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  detalleLinea: { fontSize: 12.5, fontWeight: '700', color: PastelColors.textoPrincipal },
  inputLabel: { fontSize: 12, fontWeight: '800', color: PastelColors.textoSecundario },
  filaBuscador: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    backgroundColor: PastelColors.fondo,
    borderWidth: 1.5,
    borderColor: PastelColors.lavandaBorde,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
    color: PastelColors.textoPrincipal,
  },
  btnUbicar: {
    backgroundColor: PastelColors.durazno,
    borderColor: PastelColors.duraznoBorde,
    borderWidth: 1.5,
    borderBottomWidth: 3.5,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnUbicarTexto: { fontSize: 12.5, fontWeight: '900', color: PastelColors.textoPrincipal },
  miniMapaContenedor: {
    height: 175,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: PastelColors.lavandaBorde,
    backgroundColor: PastelColors.fondo,
  },
  ayudaMapa: {
    fontSize: 11.5,
    fontWeight: '700',
    color: PastelColors.textoSecundario,
    textAlign: 'center',
  },
  filaCardinales: { flexDirection: 'row', gap: 8 },
  chipCardinal: {
    flex: 1,
    backgroundColor: PastelColors.fondo,
    borderWidth: 1.5,
    borderColor: PastelColors.lavandaBorde,
    borderRadius: 12,
    paddingVertical: 8,
    alignItems: 'center',
  },
  chipCardinalActivo: {
    backgroundColor: PastelColors.menta,
    borderColor: PastelColors.mentaBorde,
  },
  chipCardinalTexto: { fontSize: 12, fontWeight: '800', color: PastelColors.textoPrincipal },
  modalBotones: { flexDirection: 'row', gap: 10, marginTop: 4 },
  btnIrMapa: {
    flex: 1,
    backgroundColor: PastelColors.menta,
    borderColor: PastelColors.mentaBorde,
    borderWidth: 1.5,
    borderBottomWidth: 3.5,
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: 'center',
  },
  btnIrChat: {
    flex: 1,
    backgroundColor: PastelColors.lavanda,
    borderColor: PastelColors.lavandaBorde,
    borderWidth: 1.5,
    borderBottomWidth: 3.5,
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: 'center',
  },
  btnCancelar: {
    flex: 1,
    backgroundColor: PastelColors.lavanda,
    borderColor: PastelColors.lavandaBorde,
    borderWidth: 1.5,
    borderBottomWidth: 3.5,
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: 'center',
  },
  btnGuardar: {
    flex: 1,
    backgroundColor: PastelColors.menta,
    borderColor: PastelColors.mentaBorde,
    borderWidth: 1.5,
    borderBottomWidth: 3.5,
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: 'center',
  },
  btnAccionTexto: { fontSize: 13, fontWeight: '900', color: PastelColors.textoPrincipal },
});