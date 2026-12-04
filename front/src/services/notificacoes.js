import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { getPermissionsAsync, requestPermissionsAsync } from 'expo-notifications/build/NotificationPermissions';
import { setNotificationHandler } from 'expo-notifications/build/NotificationsHandler';
import { SchedulableTriggerInputTypes } from 'expo-notifications/build/Notifications.types';
import { AndroidImportance } from 'expo-notifications/build/NotificationChannelManager.types';
import { setNotificationChannelAsync } from 'expo-notifications/build/setNotificationChannelAsync';
import { scheduleNotificationAsync } from 'expo-notifications/build/scheduleNotificationAsync';
import { cancelScheduledNotificationAsync } from 'expo-notifications/build/cancelScheduledNotificationAsync';
import { getAllScheduledNotificationsAsync } from 'expo-notifications/build/getAllScheduledNotificationsAsync';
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

// `identificador` reaproveita o ID de um lembrete existente: o sistema troca o
// antigo pelo novo, e o notificationId salvo na consulta continua válido.
export const agendarLembreteConsulta = async (consulta, nomeMedico, minutosAntes = 60, identificador) => {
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
    ...(identificador ? { identifier: identificador } : {}),
    content: {
      title: 'Lembrete de consulta',
      body: `Sua consulta com ${nomeMedico} está marcada para ${formatarData(consulta.data)} às ${consulta.hora}.`,
      // data/hora/minutos permitem conferir depois se a consulta mudou (sincronizarLembretes)
      data: { consultaId: consulta.id, data: consulta.data, hora: consulta.hora, minutosAntes, nomeMedico },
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

// Faz os lembretes deste aparelho acompanharem a API (Aulas 08–09).
// A remarcação pode acontecer em outro aparelho (o médico remarca, DA-13) e o
// cancelamento também, mas o lembrete só existe no aparelho que o agendou. Por
// isso, a cada vez que a lista de consultas é carregada aqui:
// - consulta cancelada ou que não existe mais -> o lembrete é apagado;
// - consulta com outra data/hora -> o lembrete é reagendado com o mesmo ID.
// Devolve { reagendados, cancelados }; nunca lança erro (é uma tarefa de fundo).
export const sincronizarLembretes = async (consultas) => {
  const resumo = { reagendados: 0, cancelados: 0 };
  if (Platform.OS === 'web') return resumo;

  let agendados;
  try {
    agendados = await getAllScheduledNotificationsAsync();
  } catch {
    return resumo;
  }

  const porId = new Map(consultas.map((c) => [String(c.id), c]));
  for (const lembrete of agendados) {
    const dados = lembrete.content?.data;
    if (!dados?.consultaId) continue;

    const consulta = porId.get(String(dados.consultaId));
    try {
      if (!consulta || consulta.status === 'cancelada') {
        await cancelScheduledNotificationAsync(lembrete.identifier);
        resumo.cancelados += 1;
      } else if (dados.data && (dados.data !== consulta.data || dados.hora !== consulta.hora)) {
        await agendarLembreteConsulta(
          consulta,
          dados.nomeMedico || consulta.medicoNome || 'seu médico',
          dados.minutosAntes ?? consulta.lembreteMinutos ?? 60,
          lembrete.identifier,
        );
        resumo.reagendados += 1;
      }
    } catch {
      // Um lembrete com problema não impede os outros.
    }
  }
  return resumo;
};

// Situação do push remoto. O app ainda não registra push na API: o lembrete é
// local (DA-06). Esta função diz o motivo, para a tela mostrar em vez de esconder.
export const situacaoPush = () => {
  if (Platform.OS === 'web') {
    return { disponivel: false, motivo: 'Push indisponível no navegador.' };
  }
  if (Constants.executionEnvironment === 'storeClient') {
    return {
      disponivel: false,
      motivo: 'Push indisponível no Expo Go: exige development build. O lembrete local continua valendo.',
    };
  }
  return {
    disponivel: false,
    motivo: 'Push ainda não registrado na API da clínica. O lembrete local continua valendo.',
  };
};
