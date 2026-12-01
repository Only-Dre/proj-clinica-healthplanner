import { Alert, Platform } from 'react-native';

// Alert.alert do React Native não faz nada no react-native-web (é uma função
// vazia). Sem este helper, no navegador nenhuma mensagem aparecia e os
// callbacks dos botões (ex.: "OK" -> voltar, "Excluir") nunca eram chamados.
export const alerta = (titulo, mensagem, botoes) => {
  if (Platform.OS !== 'web') {
    Alert.alert(titulo, mensagem, botoes);
    return;
  }

  const texto = [titulo, mensagem].filter(Boolean).join('\n\n');
  const cancelar = botoes?.find((b) => b.style === 'cancel');
  const acao = botoes?.find((b) => b.style !== 'cancel');

  if (cancelar && acao) {
    if (window.confirm(texto)) acao.onPress?.();
    else cancelar.onPress?.();
    return;
  }

  window.alert(texto);
  acao?.onPress?.();
};
