import { Image, StyleSheet, Text, View } from 'react-native';
import { cores } from '../theme';

const iniciais = (nome = '') =>
  nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

// Foto redonda; sem foto, mostra as iniciais do nome.
const Avatar = ({ nome, fotoUri, tamanho = 44 }) => {
  const forma = { width: tamanho, height: tamanho, borderRadius: tamanho / 2 };
  return fotoUri ? (
    <Image source={{ uri: fotoUri }} style={[styles.foto, forma]} />
  ) : (
    <View style={[styles.vazio, forma]}>
      <Text style={[styles.texto, { fontSize: tamanho * 0.36 }]}>{iniciais(nome) || '?'}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  foto: { backgroundColor: cores.primariaClara },
  vazio: { backgroundColor: cores.primariaClara, alignItems: 'center', justifyContent: 'center' },
  texto: { color: cores.primariaEscura, fontWeight: '700' },
});

export default Avatar;
