// Configuração do Expo (substitui o antigo app.json).
//
// Usamos app.config.js para poder ler variáveis de ambiente na hora do build
// (arquivo .env local ou variáveis do EAS). Os nomes estão em .env.example;
// nenhum valor fica versionado.

// Incrementar a cada envio para as lojas (o Google Play recusa um versionCode repetido).
const ANDROID_VERSION_CODE = 1;
const IOS_BUILD_NUMBER = '1';

module.exports = {
  expo: {
    name: 'HealthPlanner',
    slug: 'app_clinica',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'light',
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.onlydre.appclinica',
      buildNumber: IOS_BUILD_NUMBER,
    },
    android: {
      package: 'com.onlydre.app_clinica',
      versionCode: ANDROID_VERSION_CODE,
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#ffffff',
      },
      // Justificativa de cada permissão: README.md, seção "Permissões".
      permissions: [
        'android.permission.USE_BIOMETRIC',
        'android.permission.USE_FINGERPRINT',
        'android.permission.ACCESS_COARSE_LOCATION',
        'android.permission.ACCESS_FINE_LOCATION',
      ],
      // Permissões que bibliotecas adicionam por padrão, mas o app não usa.
      blockedPermissions: [
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.WRITE_EXTERNAL_STORAGE',
        'android.permission.SYSTEM_ALERT_WINDOW',
        'android.permission.RECORD_AUDIO',
      ],
    },
    web: {
      favicon: './assets/favicon.png',
    },
    plugins: [
      'expo-status-bar',
      // Cofre do token de sessão (Keystore/Keychain), ver src/services/cofre.js.
      'expo-secure-store',
      [
        'expo-image-picker',
        {
          cameraPermission: 'O HealthPlanner precisa da câmera para adicionar a foto de perfil de médicos e pacientes.',
          microphonePermission: false,
          // O app só tira foto com a câmera; não abre a galeria.
          photosPermission: false,
        },
      ],
      [
        'expo-local-authentication',
        {
          faceIDPermission: 'Use o Face ID para desbloquear a sessão salva do HealthPlanner.',
        },
      ],
      [
        'expo-location',
        {
          locationWhenInUsePermission:
            'O HealthPlanner usa sua localização enquanto o app está aberto para estimar a distância até a clínica.',
          // Localização só em primeiro plano: nada de "sempre" nem segundo plano.
          locationAlwaysAndWhenInUsePermission: false,
          locationAlwaysPermission: false,
        },
      ],
      [
        // Mapa da clínica. No Expo Go funciona sem chave; no APK o Google Maps
        // exige GOOGLE_MAPS_API_KEY (variável secreta do EAS, nunca no .env.example).
        'react-native-maps',
        { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY },
      ],
      [
        'expo-notifications',
        {
          color: '#0E7490',
        },
      ],
      [
        'expo-splash-screen',
        {
          image: './assets/splash-icon.png',
          resizeMode: 'contain',
          backgroundColor: '#ffffff',
          imageWidth: 200,
        },
      ],
      [
        'expo-build-properties',
        {
          android: {
            // Os servidores de teste (API na porta 3002) usam HTTP. Sem isto, o APK
            // de release bloqueia essas conexões. Remover quando a API tiver HTTPS.
            usesCleartextTraffic: true,
          },
        },
      ],
    ],
    extra: {
      // Preenchido depois de rodar `eas init` (ver README, seção "Build").
      ...(process.env.EAS_PROJECT_ID ? { eas: { projectId: process.env.EAS_PROJECT_ID } } : {}),
    },
  },
};
