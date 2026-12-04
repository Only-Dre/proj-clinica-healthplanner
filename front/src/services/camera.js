import * as ImagePicker from 'expo-image-picker';

// Câmera do aparelho (Aula 06). Não mostra nada na tela: devolve o que
// aconteceu e a tela decide a mensagem. Nunca lança erro.
//
// { status: 'ok', uri }
// { status: 'cancelada' }                       usuário fechou a câmera
// { status: 'negada', podePerguntarNovamente }  permissão recusada
// { status: 'erro' }                            câmera indisponível ou falhou
export const tirarFotoPerfil = async () => {
  try {
    const permissao = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissao.granted) {
      return { status: 'negada', podePerguntarNovamente: permissao.canAskAgain !== false };
    }

    const resultado = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    const uri = !resultado.canceled && resultado.assets?.[0]?.uri;
    return uri ? { status: 'ok', uri } : { status: 'cancelada' };
  } catch {
    return { status: 'erro' };
  }
};
