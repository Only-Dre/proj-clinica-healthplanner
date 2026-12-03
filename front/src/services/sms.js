import * as SMS from 'expo-sms';
import { alerta } from '../utils/alerta';
import { formatarData } from '../utils/datas';

// Abre o app de mensagens do aparelho com o texto pronto; quem envia é o
// usuário (o app não manda SMS sozinho e não usa gateway pago).
// Sem SMS (navegador, tablet sem chip) segue direto para `depois`.
export const oferecerSms = async ({ telefone, mensagem, depois = () => {} }) => {
  let disponivel = false;
  try {
    disponivel = !!telefone && (await SMS.isAvailableAsync());
  } catch {}

  if (!disponivel) {
    depois();
    return;
  }

  alerta('Avisar o paciente por SMS?', mensagem, [
    { text: 'Agora não', style: 'cancel', onPress: depois },
    {
      text: 'Enviar SMS',
      onPress: async () => {
        try {
          await SMS.sendSMSAsync([telefone.replace(/[^\d+]/g, '')], mensagem);
        } catch {
          alerta('SMS não enviado', 'Não foi possível abrir o app de mensagens.');
        }
        depois();
      },
    },
  ]);
};

export const mensagemAgendamento = (consulta, nomeMedico) =>
  `HealthPlanner: sua consulta com ${nomeMedico} está confirmada para ${formatarData(consulta.data)} às ${consulta.hora}.`;

export const mensagemCancelamento = (consulta, nomeMedico) =>
  `HealthPlanner: sua consulta com ${nomeMedico} de ${formatarData(consulta.data)} às ${consulta.hora} foi cancelada.`;
