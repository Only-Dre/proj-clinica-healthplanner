import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Cofre do token de sessão (Aula 04).
//
// No celular o token fica no expo-secure-store: Keystore no Android e Keychain
// no iOS, criptografado pelo sistema. Só o token passa por aqui; dados que não
// são segredo (como o usuário logado) continuam no useStorage.
//
// No navegador não existe cofre seguro: o token vai para o localStorage, como
// antes. Isso está declarado no README (Limitações conhecidas).

const CHAVE_TOKEN = 'token';

// Se o módulo nativo falhar (ex.: Expo Go sem o módulo), a sessão vale só
// enquanto o app estiver aberto, em vez de cair para um armazenamento aberto.
let tokenEmMemoria = null;

const naWeb = () => Platform.OS === 'web';

export const lerToken = async () => {
  if (naWeb()) return globalThis.localStorage?.getItem(CHAVE_TOKEN) ?? null;
  try {
    return (await SecureStore.getItemAsync(CHAVE_TOKEN)) ?? tokenEmMemoria;
  } catch {
    return tokenEmMemoria;
  }
};

export const salvarToken = async (token) => {
  if (naWeb()) {
    globalThis.localStorage?.setItem(CHAVE_TOKEN, token);
    return;
  }
  try {
    await SecureStore.setItemAsync(CHAVE_TOKEN, token);
    tokenEmMemoria = null;
  } catch {
    tokenEmMemoria = token;
  }
};

export const apagarToken = async () => {
  tokenEmMemoria = null;
  if (naWeb()) {
    globalThis.localStorage?.removeItem(CHAVE_TOKEN);
    return;
  }
  try {
    await SecureStore.deleteItemAsync(CHAVE_TOKEN);
  } catch {
    // Nada salvo ou cofre indisponível: não há o que apagar.
  }
};
