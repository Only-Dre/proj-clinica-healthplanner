import Constants from 'expo-constants';

// Troque pela porta usada no app.listen(...) do servidor/auth-api.js
const PORTA_API = 3001;

// URL de produção (quando existir uma API publicada, troque aqui).
// Precisa estar definida: em builds de release (__DEV__ === false) ela é usada
// e, se não existir, o app quebra com ReferenceError ao importar este módulo.
const PROD_URL = 'https://api.seudominio.com';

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
