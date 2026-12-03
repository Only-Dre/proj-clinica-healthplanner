import { Platform } from 'react-native';
import { getPermissionsAsync, requestPermissionsAsync } from 'expo-notifications/build/NotificationPermissions';
import { setNotificationHandler } from 'expo-notifications/build/NotificationsHandler';
import { SchedulableTriggerInputTypes } from 'expo-notifications/build/Notifications.types';
import { AndroidImportance } from 'expo-notifications/build/NotificationChannelManager.types';
import { setNotificationChannelAsync } from 'expo-notifications/build/setNotificationChannelAsync';
import { scheduleNotificationAsync } from 'expo-notifications/build/scheduleNotificationAsync';
import { cancelScheduledNotificationAsync } from 'expo-notifications/build/cancelScheduledNotificationAsync';
import { formatarData } from '../utils/datas';

setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const dataHoraConsulta = (consulta) => {
  const [ano, mes, dia] = consulta.data.split('-').map(Number);
  const [hora, minuto] = consulta.hora.split(':').map(Number);
  return new Date(ano, mes - 1, dia, hora, minuto);
};

// Opções da caixa "Lembrete" (minutos antes da consulta; 0 = sem lembrete).
export const OPCOES_LEMBRETE = [
  { minutos: 0, rotulo: 'Sem lembrete' },
  { minutos: 15, rotulo: '15 minutos antes' },
  { minutos: 60, rotulo: '1 hora antes' },
  { minutos: 1440, rotulo: '1 dia antes' },
];

// Diz, antes de salvar, se este aparelho consegue agendar lembretes. A tela
// deixa a caixa "Lembrete" desabilitada (cinza) com o motivo quando não dá.
export const verificarLembretes = async () => {
  if (Platform.OS === 'web') {
    return { disponivel: false, motivo: 'Lembretes só funcionam no app do celular, não no navegador.' };
  }
  try {
    const permissao = await getPermissionsAsync();
    if (!permissao.granted && permissao.canAskAgain === false) {
      return {
        disponivel: false,
        motivo: 'As notificações do app estão bloqueadas. Libere nos ajustes do aparelho para usar lembretes.',
      };
    }
    return { disponivel: true, motivo: '' };
  } catch (e) {
    // Ex.: módulo nativo ausente nesta versão do Expo Go
    return { disponivel: false, motivo: `Este aparelho não permite agendar lembretes (${e.message}).` };
  }
};

export const agendarLembreteConsulta = async (consulta, nomeMedico, minutosAntes = 60) => {
  if (Platform.OS === 'web') {
    throw new Error('Notificações locais estão disponíveis somente no aplicativo mobile.');
  }

  if (Platform.OS === 'android') {
    await setNotificationChannelAsync('consultas', {
      name: 'Lembretes de consultas',
      importance: AndroidImportance.DEFAULT,
    });
  }

  let permissao = await getPermissionsAsync();
  if (!permissao.granted) {
    permissao = await requestPermissionsAsync();
  }
  if (!permissao.granted) {
    throw new Error('Permissão de notificações não concedida.');
  }

  const consultaEm = dataHoraConsulta(consulta);
  const antes = new Date(consultaEm.getTime() - minutosAntes * 60 * 1000);
  // Se a antecedência já passou (consulta muito próxima), avisa na hora da consulta.
  const lembreteEm = antes > new Date() ? antes : consultaEm;

  return scheduleNotificationAsync({
    content: {
      title: 'Lembrete de consulta',
      body: `Sua consulta com ${nomeMedico} está marcada para ${formatarData(consulta.data)} às ${consulta.hora}.`,
      data: { consultaId: consulta.id },
    },
    trigger: {
      type: SchedulableTriggerInputTypes.DATE,
      date: lembreteEm,
      channelId: 'consultas',
    },
  });
};

export const cancelarLembreteConsulta = (identificador) =>
  identificador
    ? cancelScheduledNotificationAsync(identificador)
    : Promise.resolve();
