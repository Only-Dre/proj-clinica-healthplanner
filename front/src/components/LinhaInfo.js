import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { cores, espaco, fonte } from '../theme';

// Linha "ícone + texto" usada nos cartões das listagens.
const LinhaInfo = ({ icone, texto }) => (
  <View style={styles.linha}>
    <Ionicons name={icone} size={16} color={cores.textoSuave} />
    <Text style={styles.texto}>{texto || '—'}</Text>
  </View>
);

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm },
  texto: { flex: 1, color: cores.texto, fontSize: fonte.normal },
});

export default LinhaInfo;
