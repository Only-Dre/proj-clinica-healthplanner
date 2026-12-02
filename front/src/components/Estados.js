import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { cores, espaco, fonte, raio } from '../theme';
import Botao from './Botao';

// Telas de carregando / erro / lista vazia, iguais em todas as listagens.

export const Carregando = ({ texto }) => (
  <View style={styles.centro}>
    <ActivityIndicator size="large" color={cores.primaria} />
    {!!texto && <Text style={styles.texto}>{texto}</Text>}
  </View>
);

export const ErroCarregamento = ({ titulo, mensagem, onTentarNovamente }) => (
  <View style={styles.centro}>
    <Ionicons name="cloud-offline-outline" size={48} color={cores.perigo} />
    <Text style={styles.titulo}>{titulo}</Text>
    {!!mensagem && <Text style={styles.texto}>{mensagem}</Text>}
    {onTentarNovamente && (
      <Botao titulo="Tentar novamente" icone="refresh" onPress={onTentarNovamente} style={styles.botao} />
    )}
  </View>
);

export const ListaVazia = ({ icone = 'file-tray-outline', texto }) => (
  <View style={styles.vazio}>
    <Ionicons name={icone} size={40} color={cores.textoSuave} />
    <Text style={styles.texto}>{texto}</Text>
  </View>
);

export const AvisoErro = ({ texto }) => (
  <View style={styles.aviso}>
    <Ionicons name="alert-circle-outline" size={18} color={cores.perigo} />
    <Text style={styles.avisoTexto}>{texto}</Text>
  </View>
);

const styles = StyleSheet.create({
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: espaco.xl,
    gap: espaco.sm,
    backgroundColor: cores.fundo,
  },
  titulo: { fontSize: fonte.media, fontWeight: '700', color: cores.texto, textAlign: 'center' },
  texto: { color: cores.textoSuave, textAlign: 'center', fontSize: fonte.normal },
  botao: { marginTop: espaco.md, alignSelf: 'stretch' },
  vazio: { alignItems: 'center', gap: espaco.sm, marginTop: espaco.xxl },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    backgroundColor: cores.perigoClaro,
    borderRadius: raio.sm,
    padding: espaco.md,
    marginBottom: espaco.md,
  },
  avisoTexto: { flex: 1, color: cores.perigo, fontSize: fonte.pequena },
});
