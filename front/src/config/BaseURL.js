import Constants from 'expo-constants';

// Troque pela porta usada no app.listen(...) do servidor/auth-api.js
const PORTA_API = 3001;

// Com o Expo rodando (Expo Go), o IP do computador vem no hostUri, no formato
// "192.168.0.10:8081". Em celular físico, "localhost" seria o próprio celular.
const getDevURL = () => {
  const hostUri = Constants.expoConfig?.hostUri;
  const ip = hostUri?.split(':')[0];
  return ip ? `http://${ip}:${PORTA_API}` : `http://localhost:${PORTA_API}`;
};

// EXPO_PUBLIC_API_URL (ver .env.example) tem prioridade. É obrigatória no APK,
// que não tem hostUri. Atenção: variáveis EXPO_PUBLIC_* vão dentro do app
// instalado, então nunca coloque segredos nelas.
const BASE_URL = process.env.EXPO_PUBLIC_API_URL || getDevURL();

export default BASE_URL;
