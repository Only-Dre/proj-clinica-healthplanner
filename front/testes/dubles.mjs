// Dublês dos módulos nativos para os testes em Node (npm test).
//
// O app usa react-native e expo-*, que só rodam no celular. Nos testes, o
// gancho em ganchos-de-modulos.mjs troca cada um deles por um módulo falso que
// repassa as chamadas para o objeto `dubles` abaixo. Cada teste muda só o que
// precisa (ex.: a câmera recusar a permissão) e chama restaurar() no fim.

const padrao = () => ({
  'react-native': {
    Platform: { OS: 'android' },
    Alert: { alert: () => {} },
  },
  'expo-constants': {
    default: { expoConfig: { hostUri: '192.168.0.10:8081' }, executionEnvironment: 'storeClient' },
  },
  'expo-image-picker': {
    requestCameraPermissionsAsync: async () => ({ granted: true, canAskAgain: true }),
    launchCameraAsync: async () => ({ canceled: false, assets: [{ uri: 'file:///foto.jpg' }] }),
  },
  'expo-local-authentication': {
    hasHardwareAsync: async () => true,
    isEnrolledAsync: async () => true,
    authenticateAsync: async () => ({ success: true }),
  },
  'expo-location': {
    requestForegroundPermissionsAsync: async () => ({ status: 'granted', canAskAgain: true }),
    getCurrentPositionAsync: async () => ({ coords: { latitude: -22.0, longitude: -47.9, accuracy: 10 } }),
    Accuracy: { Balanced: 3 },
  },
  'expo-sms': {
    isAvailableAsync: async () => true,
    sendSMSAsync: async () => ({ result: 'sent' }),
  },
  'expo-secure-store': {
    getItemAsync: async () => null,
    setItemAsync: async () => {},
    deleteItemAsync: async () => {},
  },
  '@react-native-async-storage/async-storage': {
    default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} },
  },
  'expo-notifications/build/NotificationPermissions': {
    getPermissionsAsync: async () => ({ granted: true, canAskAgain: true }),
    requestPermissionsAsync: async () => ({ granted: true, canAskAgain: true }),
  },
  'expo-notifications/build/NotificationsHandler': { setNotificationHandler: () => {} },
  'expo-notifications/build/Notifications.types': { SchedulableTriggerInputTypes: { DATE: 'date' } },
  'expo-notifications/build/NotificationChannelManager.types': { AndroidImportance: { DEFAULT: 3 } },
  'expo-notifications/build/setNotificationChannelAsync': { setNotificationChannelAsync: async () => {} },
  'expo-notifications/build/scheduleNotificationAsync': {
    scheduleNotificationAsync: async (pedido) => pedido.identifier ?? 'lembrete-novo',
  },
  'expo-notifications/build/cancelScheduledNotificationAsync': {
    cancelScheduledNotificationAsync: async () => {},
  },
  'expo-notifications/build/getAllScheduledNotificationsAsync': {
    getAllScheduledNotificationsAsync: async () => [],
  },
});

export const dubles = padrao();

// Volta todos os dublês ao comportamento padrão (tudo liberado e funcionando).
export const restaurar = () => {
  const novo = padrao();
  for (const modulo of Object.keys(novo)) dubles[modulo] = novo[modulo];
};

globalThis.__dubles = dubles;
