import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { alerta } from '../utils/alerta';
import { cores, espaco, fonte } from '../theme';

// Foto de perfil tirada com a câmera (médico e paciente). A foto é opcional:
// qualquer recusa ou erro só avisa, e o cadastro continua.
const FotoPerfil = ({ fotoUri, onChange, disabled, quem }) => {
  const capturar = async () => {
    try {
      const permissao = await ImagePicker.requestCameraPermissionsAsync();
      if (!permissao.granted) {
        alerta(
          'Permissão de câmera necessária',
          permissao.canAskAgain
            ? `Permita o acesso à câmera para fotografar o perfil ${quem}. A foto é opcional.`
            : 'O acesso à câmera está bloqueado. Você pode habilitá-lo nos ajustes do aparelho. A foto é opcional.',
          permissao.canAskAgain
            ? [{ text: 'OK' }]
            : [
                { text: 'Agora não', style: 'cancel' },
                { text: 'Abrir ajustes', onPress: () => Linking.openSettings() },
              ],
        );
        return;
      }

      const resultado = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      const uri = !resultado.canceled && resultado.assets?.[0]?.uri;
      if (uri) onChange(uri);
    } catch {
      alerta(
        'Erro ao abrir a câmera',
        'Não foi possível capturar a foto. Você ainda pode concluir o cadastro sem ela.',
      );
    }
  };

  return (
    <Pressable
      style={styles.area}
      onPress={capturar}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel="Adicionar ou alterar foto de perfil"
    >
      <View>
        {fotoUri ? (
          <Image source={{ uri: fotoUri }} style={styles.foto} />
        ) : (
          <View style={[styles.foto, styles.vazia]}>
            <Ionicons name="person" size={56} color={cores.primaria} />
          </View>
        )}
        <View style={styles.selo}>
          <Ionicons name="camera" size={18} color={cores.branco} />
        </View>
      </View>
      <Text style={styles.acao}>
        {fotoUri ? 'Alterar foto de perfil' : 'Adicionar foto de perfil (opcional)'}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  area: { alignItems: 'center', marginBottom: espaco.sm },
  foto: { width: 120, height: 120, borderRadius: 60, backgroundColor: cores.primariaClara },
  vazia: { alignItems: 'center', justifyContent: 'center' },
  selo: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: cores.primaria,
    borderWidth: 2,
    borderColor: cores.branco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acao: { color: cores.primaria, fontSize: fonte.normal, fontWeight: '600', marginTop: espaco.sm },
});

export default FotoPerfil;
