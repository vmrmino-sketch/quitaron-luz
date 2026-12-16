import { SelectorBarrio, useBarrios } from '@/modules/barrios';
import { PastelColors } from '@/shared/theme/pastelColors';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MensajeBarrio, useChatBarrio } from '../hooks/useChatBarrio';

export function ChatBarrioScreen() {
  const { barrios, barrioActivo, seleccionarBarrio } = useBarrios();
  const {
    mensajes,
    cargando,
    enviando,
    autorActual,
    enviarMensaje,
    editarMensaje,
    eliminarMensaje,
  } = useChatBarrio(barrioActivo);

  const [texto, setTexto] = useState('');
  const [mensajeEditando, setMensajeEditando] = useState<MensajeBarrio | null>(null);

  const iniciarEdicion = (mensaje: MensajeBarrio) => {
    setMensajeEditando(mensaje);
    setTexto(mensaje.contenido);
  };

  const cancelarEdicion = () => {
    setMensajeEditando(null);
    setTexto('');
  };

  const handleEnviarOGuardar = async () => {
    const limpio = texto.trim();
    if (!limpio || enviando) return;

    if (mensajeEditando) {
      const { error } = await editarMensaje(mensajeEditando, limpio);
      if (error) {
        Alert.alert('No se pudo editar', error.message);
        return;
      }
      cancelarEdicion();
      return;
    }

    const { error } = await enviarMensaje(limpio);
    if (error) {
      Alert.alert('No se pudo enviar', error.message);
      return;
    }

    setTexto('');
  };

  const confirmarEliminar = (mensaje: MensajeBarrio) => {
    Alert.alert(
      'Eliminar mensaje',
      '¿Deseas eliminar este mensaje?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            if (mensajeEditando?.id === mensaje.id) {
              cancelarEdicion();
            }
            const { error } = await eliminarMensaje(mensaje);
            if (error) {
              Alert.alert('No se pudo eliminar', error.message);
            }
          },
        },
      ]
    );
  };

  const abrirOpcionesMensaje = (mensaje: MensajeBarrio) => {
    Alert.alert('Tu mensaje', 'Elige una acción:', [
      { text: 'Cancelar', style: 'cancel' },
      { text: '✏️ Editar', onPress: () => iniciarEdicion(mensaje) },
      {
        text: '🗑️ Eliminar',
        style: 'destructive',
        onPress: () => confirmarEliminar(mensaje),
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={90}
      >
        <View style={styles.header}>
          <Text style={styles.subtitulo}>
            Grupo vecinal activo: {barrioActivo.nombre}
          </Text>
          <SelectorBarrio
            barrios={barrios}
            barrioActivo={barrioActivo}
            onSelect={(b) => {
              cancelarEdicion();
              seleccionarBarrio(b);
            }}
          />
        </View>

        {cargando ? (
          <View style={styles.centro}>
            <ActivityIndicator size="large" color={PastelColors.textoPrincipal} />
          </View>
        ) : (
          <FlatList
            data={mensajes}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.lista}
            ListEmptyComponent={
              <Text style={styles.vacio}>
                Aún no hay mensajes en {barrioActivo.nombre}. ¡Escribe el primero!
              </Text>
            }
            renderItem={({ item }) => {
              const esMio = item.autor === autorActual;
              const editandoEste = mensajeEditando?.id === item.id;
              return (
                <TouchableOpacity
                  activeOpacity={esMio ? 0.85 : 1}
                  onLongPress={esMio ? () => abrirOpcionesMensaje(item) : undefined}
                  style={[styles.burbuja, editandoEste && styles.burbujaEditando]}
                >
                  <View style={styles.filaAutor}>
                    <Text style={styles.autor}>{item.autor}</Text>
                    {esMio && (
                      <View style={styles.accionesFila}>
                        <TouchableOpacity
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          onPress={() => iniciarEdicion(item)}
                        >
                          <Text style={styles.iconoAccion}>✏️</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          onPress={() => confirmarEliminar(item)}
                        >
                          <Text style={styles.iconoAccion}>🗑️</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                  <Text style={styles.contenido}>{item.contenido}</Text>
                </TouchableOpacity>
              );
            }}
          />
        )}

        {mensajeEditando && (
          <View style={styles.barraEdicion}>
            <Text style={styles.textoEditando} numberOfLines={1}>
              ✏️ Editando mensaje...
            </Text>
            <TouchableOpacity onPress={cancelarEdicion}>
              <Text style={styles.btnCancelarEdicion}>✕ Cancelar</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder={
              mensajeEditando
                ? 'Edita tu mensaje...'
                : `Escribe en ${barrioActivo.nombre}...`
            }
            placeholderTextColor="#8B86A3"
            value={texto}
            onChangeText={setTexto}
            onSubmitEditing={handleEnviarOGuardar}
          />
          <TouchableOpacity
            activeOpacity={0.85}
            disabled={enviando}
            style={styles.btnEnviar}
            onPress={handleEnviarOGuardar}
          >
            <Text style={styles.btnTexto}>
              {enviando ? '...' : mensajeEditando ? 'Guardar' : 'Enviar'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: PastelColors.fondo },
  flex: { flex: 1 },
  header: { padding: 16, paddingBottom: 8, gap: 8 },
  subtitulo: { fontSize: 12, fontWeight: '700', color: PastelColors.textoSecundario },
  centro: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  lista: { paddingHorizontal: 16, paddingVertical: 8, gap: 10, flexGrow: 1 },
  vacio: {
    textAlign: 'center',
    color: PastelColors.textoSecundario,
    marginTop: 28,
    fontSize: 13,
  },
  burbuja: {
    backgroundColor: PastelColors.lavanda,
    borderColor: PastelColors.lavandaBorde,
    borderWidth: 1.5,
    padding: 12,
    borderRadius: 18,
    gap: 4,
  },
  burbujaEditando: {
    borderColor: PastelColors.mentaBorde,
    borderWidth: 2,
  },
  filaAutor: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  accionesFila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  autor: { fontSize: 11, fontWeight: '800', color: PastelColors.textoSecundario },
  iconoAccion: { fontSize: 13 },
  contenido: { fontSize: 14, color: PastelColors.textoPrincipal },
  barraEdicion: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: PastelColors.durazno,
    borderTopWidth: 1,
    borderTopColor: PastelColors.duraznoBorde,
  },
  textoEditando: {
    fontSize: 12,
    fontWeight: '700',
    color: PastelColors.textoPrincipal,
    flex: 1,
  },
  btnCancelarEdicion: {
    fontSize: 12,
    fontWeight: '800',
    color: PastelColors.textoPrincipal,
  },
  inputRow: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EAE2FF',
  },
  input: {
    flex: 1,
    backgroundColor: PastelColors.fondo,
    borderWidth: 1.5,
    borderColor: '#DDD5F3',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: PastelColors.textoPrincipal,
  },
  btnEnviar: {
    backgroundColor: PastelColors.menta,
    borderColor: PastelColors.mentaBorde,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnTexto: { fontSize: 13, fontWeight: '800', color: PastelColors.textoPrincipal },
});