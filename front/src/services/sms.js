import * as SMS from 'expo-sms';
import { request } from './api';
import { alerta } from '../utils/alerta';
import { formatarData } from '../utils/datas';

// SMS por dois caminhos (Aula 13):
// 1. Pelo servidor: a API envia pelo gateway de SMS (POST /sms), sem o usuário
//    tocar em "enviar". O gateway é SIMULADO: a mensagem fica na caixa de saída
//    da API (GET /sms) e não chega a um celular de verdade.
// 2. Pelo app de mensagens do aparelho (expo-sms): abre com o texto pronto e
//    quem envia é o usuário. Não existe no navegador nem em tablet sem chip.
// Se o gateway falhar, o app oferece o app de mensagens (quando existe).

export const enviarSmsPeloServidor = (telefone, mensagem) =>
  request('/sms', { method: 'POST', body: { telefone, mensagem } });

// Caixa de saída do gateway simulado, da mais recente para a mais antiga.
export const listarSmsEnviados = () => request('/sms');

const appDeMensagensDisponivel = async () => {
  try {
    return await SMS.isAvailableAsync();
  } catch {
    return false;
  }
};

const abrirAppDeMensagens = async (telefone, mensagem) => {
  try {
    await SMS.sendSMSAsync([telefone.replace(/[^\d+]/g, '')], mensagem);
  } catch {
    alerta('SMS não enviado', 'Não foi possível abrir o app de mensagens.');
  }
};

export const oferecerSms = async ({ telefone, mensagem, depois = () => {} }) => {
  if (!telefone) {
    depois();
    return;
  }
  const temAppDeMensagens = await appDeMensagensDisponivel();

  const peloServidor = async () => {
    try {
      await enviarSmsPeloServidor(telefone, mensagem);
      alerta('SMS enviado', 'Enviado pelo gateway da clínica (simulado).', [{ text: 'OK', onPress: depois }]);
    } catch (falha) {
      if (temAppDeMensagens) {
        alerta('SMS não enviado pelo servidor', `${falha.message}\n\nAbrir o app de mensagens?`, [
          { text: 'Agora não', style: 'cancel', onPress: depois },
          {
            text: 'App de mensagens',
            onPress: async () => {
              await abrirAppDeMensagens(telefone, mensagem);
              depois();
            },
          },
        ]);
      } else {
        alerta('SMS não enviado', falha.message, [{ text: 'OK', onPress: depois }]);
      }
    }
  };

  // No navegador o alerta vira confirmar/cancelar e usa o primeiro botão de
  // ação: por isso "Pelo servidor" vem antes do app de mensagens.
  const botoes = [
    { text: 'Agora não', style: 'cancel', onPress: depois },
    { text: 'Pelo servidor', onPress: peloServidor },
  ];
  if (temAppDeMensagens) {
    botoes.push({
      text: 'App de mensagens',
      onPress: async () => {
        await abrirAppDeMensagens(telefone, mensagem);
        depois();
      },
    });
  }

  alerta('Avisar o paciente por SMS?', mensagem, botoes);
};

export const mensagemAgendamento = (consulta, nomeMedico) =>
  `HealthPlanner: sua consulta com ${nomeMedico} está confirmada para ${formatarData(consulta.data)} às ${consulta.hora}.`;

export const mensagemCancelamento = (consulta, nomeMedico) =>
  `HealthPlanner: sua consulta com ${nomeMedico} de ${formatarData(consulta.data)} às ${consulta.hora} foi cancelada.`;
