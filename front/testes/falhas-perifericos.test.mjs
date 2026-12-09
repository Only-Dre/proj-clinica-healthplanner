// Cenários de falha dos periféricos e serviços externos (Aula 14).
// Rode com: npm test
//
// Cada teste faz um recurso falhar de propósito (permissão negada, sensor
// ausente, módulo nativo com erro, servidor fora do ar) e confere que o
// service devolve um resultado tratável pela tela, em vez de lançar um erro
// sem mensagem ou deixar a tela em branco.
import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { dubles, restaurar } from './dubles.mjs';

const { tirarFotoPerfil } = await import('../src/services/camera.js');
const { verificarBiometria, autenticarComBiometria } = await import('../src/services/biometria.js');
const { obterPermissaoEPosicao } = await import('../src/services/localizacao.js');
const notificacoes = await import('../src/services/notificacoes.js');
const { lerToken, salvarToken, apagarToken } = await import('../src/services/cofre.js');
const { getJsonExterno } = await import('../src/services/httpExterno.js');
const { buscarEnderecoPorCep } = await import('../src/services/cep.js');
const { request } = await import('../src/services/api.js');
const { oferecerSms } = await import('../src/services/sms.js');

const fetchOriginal = globalThis.fetch;

afterEach(async () => {
  restaurar();
  globalThis.fetch = fetchOriginal;
  await apagarToken();
});

// Guarda os alertas mostrados pelo app (Alert.alert no celular).
const capturarAlertas = () => {
  const alertas = [];
  dubles['react-native'].Alert.alert = (titulo, mensagem, botoes) => alertas.push({ titulo, mensagem, botoes });
  return alertas;
};

const botao = (alerta, texto) => alerta.botoes.find((b) => b.text === texto);

describe('Câmera (foto de perfil)', () => {
  test('permissão negada com "não perguntar de novo": devolve negada sem abrir a câmera', async () => {
    let abriu = false;
    dubles['expo-image-picker'].requestCameraPermissionsAsync = async () => ({ granted: false, canAskAgain: false });
    dubles['expo-image-picker'].launchCameraAsync = async () => {
      abriu = true;
    };

    assert.deepEqual(await tirarFotoPerfil(), { status: 'negada', podePerguntarNovamente: false });
    assert.equal(abriu, false);
  });

  test('permissão negada uma vez: ainda pode perguntar de novo', async () => {
    dubles['expo-image-picker'].requestCameraPermissionsAsync = async () => ({ granted: false, canAskAgain: true });
    assert.deepEqual(await tirarFotoPerfil(), { status: 'negada', podePerguntarNovamente: true });
  });

  test('usuário fecha a câmera sem tirar foto: cancelada, sem erro', async () => {
    dubles['expo-image-picker'].launchCameraAsync = async () => ({ canceled: true, assets: null });
    assert.deepEqual(await tirarFotoPerfil(), { status: 'cancelada' });
  });

  test('câmera quebrada ou ocupada: devolve erro em vez de lançar', async () => {
    dubles['expo-image-picker'].launchCameraAsync = async () => {
      throw new Error('Camera not available');
    };
    assert.deepEqual(await tirarFotoPerfil(), { status: 'erro' });
  });

  test('caminho feliz: devolve a foto', async () => {
    assert.deepEqual(await tirarFotoPerfil(), { status: 'ok', uri: 'file:///foto.jpg' });
  });
});

describe('Biometria', () => {
  test('aparelho sem sensor: indisponível com o motivo', async () => {
    dubles['expo-local-authentication'].hasHardwareAsync = async () => false;
    assert.deepEqual(await verificarBiometria(), {
      disponivel: false,
      motivo: 'Este aparelho não possui sensor biométrico.',
    });
  });

  test('sensor sem digital cadastrada: indisponível com o motivo', async () => {
    dubles['expo-local-authentication'].isEnrolledAsync = async () => false;
    assert.equal((await verificarBiometria()).motivo, 'Este aparelho não possui biometria cadastrada.');
  });

  test('módulo nativo com erro: indisponível, sem lançar', async () => {
    dubles['expo-local-authentication'].hasHardwareAsync = async () => {
      throw new Error('native module missing');
    };
    assert.equal((await verificarBiometria()).disponivel, false);
  });

  test('usuário escolhe "Entrar com e-mail e senha": cancelado (saída por senha)', async () => {
    dubles['expo-local-authentication'].authenticateAsync = async () => ({ success: false, error: 'user_cancel' });
    assert.deepEqual(await autenticarComBiometria(), { ok: false, cancelado: true });
  });

  test('digital bloqueada por tentativas: falha que não é cancelamento', async () => {
    dubles['expo-local-authentication'].authenticateAsync = async () => ({ success: false, error: 'lockout' });
    assert.deepEqual(await autenticarComBiometria(), { ok: false, cancelado: false });
  });
});

describe('GPS (distância até a clínica)', () => {
  test('permissão negada: não lê a posição e informa se pode perguntar de novo', async () => {
    let leu = false;
    dubles['expo-location'].requestForegroundPermissionsAsync = async () => ({ status: 'denied', canAskAgain: false });
    dubles['expo-location'].getCurrentPositionAsync = async () => {
      leu = true;
    };

    assert.deepEqual(await obterPermissaoEPosicao(), { concedida: false, podePerguntarNovamente: false });
    assert.equal(leu, false);
  });

  test('GPS desligado: o erro chega à tela (LocalizacaoScreen trata no catch)', async () => {
    dubles['expo-location'].getCurrentPositionAsync = async () => {
      throw new Error('Location services are disabled');
    };
    await assert.rejects(obterPermissaoEPosicao(), /disabled/);
  });
});

describe('Notificações (lembrete) e push', () => {
  const consulta = { id: 7, data: '2099-05-10', hora: '14:30', lembreteMinutos: 60 };

  test('notificações bloqueadas nos ajustes: lembrete indisponível com o motivo', async () => {
    dubles['expo-notifications/build/NotificationPermissions'].getPermissionsAsync = async () => ({
      granted: false,
      canAskAgain: false,
    });
    const situacao = await notificacoes.verificarLembretes();
    assert.equal(situacao.disponivel, false);
    assert.match(situacao.motivo, /bloqueadas/);
  });

  test('módulo de notificações ausente (Expo Go antigo): indisponível, sem lançar', async () => {
    dubles['expo-notifications/build/NotificationPermissions'].getPermissionsAsync = async () => {
      throw new Error('native module missing');
    };
    assert.equal((await notificacoes.verificarLembretes()).disponivel, false);
  });

  test('usuário nega a permissão ao agendar: erro com mensagem para a tela', async () => {
    const negado = async () => ({ granted: false, canAskAgain: true });
    dubles['expo-notifications/build/NotificationPermissions'].getPermissionsAsync = negado;
    dubles['expo-notifications/build/NotificationPermissions'].requestPermissionsAsync = negado;
    await assert.rejects(
      notificacoes.agendarLembreteConsulta(consulta, 'Dr. João'),
      /Permissão de notificações não concedida/,
    );
  });

  test('consulta remarcada em outro aparelho: lembrete reagendado com o mesmo ID', async () => {
    const reagendados = [];
    dubles['expo-notifications/build/getAllScheduledNotificationsAsync'].getAllScheduledNotificationsAsync =
      async () => [
        {
          identifier: 'lembrete-7',
          content: { data: { consultaId: 7, data: '2099-05-03', hora: '09:00', minutosAntes: 60, nomeMedico: 'Dr. João' } },
        },
      ];
    dubles['expo-notifications/build/scheduleNotificationAsync'].scheduleNotificationAsync = async (pedido) => {
      reagendados.push(pedido);
      return pedido.identifier;
    };

    const resumo = await notificacoes.sincronizarLembretes([consulta]);
    assert.deepEqual(resumo, { reagendados: 1, cancelados: 0 });
    assert.equal(reagendados[0].identifier, 'lembrete-7');
    assert.equal(reagendados[0].content.data.data, '2099-05-10');
    assert.equal(reagendados[0].content.data.hora, '14:30');
  });

  test('consulta cancelada em outro aparelho: lembrete apagado', async () => {
    const apagados = [];
    dubles['expo-notifications/build/getAllScheduledNotificationsAsync'].getAllScheduledNotificationsAsync =
      async () => [{ identifier: 'lembrete-7', content: { data: { consultaId: 7, data: '2099-05-10', hora: '14:30' } } }];
    dubles['expo-notifications/build/cancelScheduledNotificationAsync'].cancelScheduledNotificationAsync = async (id) =>
      apagados.push(id);

    const resumo = await notificacoes.sincronizarLembretes([{ ...consulta, status: 'cancelada' }]);
    assert.deepEqual(resumo, { reagendados: 0, cancelados: 1 });
    assert.deepEqual(apagados, ['lembrete-7']);
  });

  test('falha ao listar lembretes agendados: sincronização não derruba a tela', async () => {
    dubles['expo-notifications/build/getAllScheduledNotificationsAsync'].getAllScheduledNotificationsAsync =
      async () => {
        throw new Error('native module missing');
      };
    assert.deepEqual(await notificacoes.sincronizarLembretes([consulta]), { reagendados: 0, cancelados: 0 });
  });

  test('push no Expo Go: indisponível com o motivo para mostrar na tela', () => {
    const push = notificacoes.situacaoPush();
    assert.equal(push.disponivel, false);
    assert.match(push.motivo, /Expo Go/);
  });
});

describe('Cofre do token (expo-secure-store)', () => {
  test('cofre nativo com erro: o token fica só na memória, sem ir para armazenamento aberto', async () => {
    const gravadosNoAsyncStorage = [];
    dubles['expo-secure-store'].setItemAsync = async () => {
      throw new Error('Keystore unavailable');
    };
    dubles['expo-secure-store'].getItemAsync = async () => {
      throw new Error('Keystore unavailable');
    };
    dubles['@react-native-async-storage/async-storage'].default.setItem = async (...args) =>
      gravadosNoAsyncStorage.push(args);

    await salvarToken('token-de-teste');
    assert.equal(await lerToken(), 'token-de-teste');
    assert.deepEqual(gravadosNoAsyncStorage, []);

    await apagarToken();
    assert.equal(await lerToken(), null);
  });
});

describe('API da clínica fora do ar ou sessão expirada (api.js)', () => {
  test('servidor desligado: mensagem em português, sem stack trace', async () => {
    globalThis.fetch = async () => {
      throw new TypeError('Network request failed');
    };
    await assert.rejects(request('/medicos'), { status: 0, message: 'Não foi possível conectar ao servidor.' });
  });

  test('servidor não responde: timeout com mensagem', async () => {
    globalThis.fetch = (_, { signal }) =>
      new Promise((_resolve, rejeitar) =>
        signal.addEventListener('abort', () => rejeitar(Object.assign(new Error('aborted'), { name: 'AbortError' }))),
      );
    await assert.rejects(request('/medicos', { timeoutMs: 20 }), /Tempo limite de 8s excedido/);
  });

  test('401: apaga o token do cofre e avisa que a sessão expirou', async () => {
    const apagados = [];
    dubles['expo-secure-store'].deleteItemAsync = async (chave) => apagados.push(chave);
    globalThis.fetch = async () => ({ ok: false, status: 401, json: async () => ({ erro: 'Token ausente ou inválido.' }) });

    await assert.rejects(request('/medicos'), { status: 401, message: 'Sessão expirada. Faça login novamente.' });
    assert.deepEqual(apagados, ['token']);
  });
});

describe('Serviço externo (ViaCEP pelo httpExterno.js)', () => {
  test('ViaCEP sem resposta: timeout com o nome do serviço', async () => {
    globalThis.fetch = (_, { signal }) =>
      new Promise((_resolve, rejeitar) =>
        signal.addEventListener('abort', () => rejeitar(Object.assign(new Error('aborted'), { name: 'AbortError' }))),
      );
    await assert.rejects(getJsonExterno('https://viacep.com.br/ws/01001000/json/', { servico: 'O serviço de CEP', timeoutMs: 20 }), {
      tipo: 'timeout',
      message: 'O serviço de CEP não respondeu em 0.02s. Tente novamente.',
    });
  });

  test('ViaCEP fora do ar (HTTP 503): mensagem com o serviço', async () => {
    globalThis.fetch = async () => ({ ok: false, status: 503 });
    await assert.rejects(buscarEnderecoPorCep('01001-000'), /serviço de CEP está indisponível/);
  });

  test('nunca envia o token da clínica para terceiros e recusa HTTP', async () => {
    let cabecalhos;
    globalThis.fetch = async (_, opcoes) => {
      cabecalhos = opcoes.headers;
      return { ok: true, json: async () => ({ logradouro: 'Praça da Sé' }) };
    };
    await salvarToken('segredo-da-clinica');
    await buscarEnderecoPorCep('01001-000');
    assert.equal(cabecalhos.Authorization, undefined);

    await assert.rejects(getJsonExterno('http://viacep.com.br/ws/01001000/json/'), { tipo: 'rede' });
  });
});

describe('SMS (gateway e app de mensagens)', () => {
  test('gateway fora do ar e aparelho sem SMS: avisa o motivo e segue o fluxo', async () => {
    const alertas = capturarAlertas();
    let seguiu = false;
    dubles['expo-sms'].isAvailableAsync = async () => false;
    globalThis.fetch = async () => ({
      ok: false,
      status: 503,
      json: async () => ({ erro: 'O gateway de SMS está fora do ar. Use o app de mensagens do aparelho.' }),
    });

    await oferecerSms({ telefone: '16999990000', mensagem: 'teste', depois: () => (seguiu = true) });
    assert.deepEqual(alertas[0].botoes.map((b) => b.text), ['Agora não', 'Pelo servidor']);

    await botao(alertas[0], 'Pelo servidor').onPress();
    assert.equal(alertas[1].titulo, 'SMS não enviado');
    assert.match(alertas[1].mensagem, /fora do ar/);

    botao(alertas[1], 'OK').onPress();
    assert.equal(seguiu, true);
  });

  test('gateway fora do ar com app de mensagens: oferece o segundo caminho', async () => {
    const alertas = capturarAlertas();
    const enviadosPeloApp = [];
    dubles['expo-sms'].sendSMSAsync = async (numeros, texto) => enviadosPeloApp.push({ numeros, texto });
    globalThis.fetch = async () => {
      throw new TypeError('Network request failed');
    };

    await oferecerSms({ telefone: '(16) 99999-0000', mensagem: 'teste' });
    await botao(alertas[0], 'Pelo servidor').onPress();
    assert.equal(alertas[1].titulo, 'SMS não enviado pelo servidor');

    await botao(alertas[1], 'App de mensagens').onPress();
    assert.deepEqual(enviadosPeloApp, [{ numeros: ['16999990000'], texto: 'teste' }]);
  });

  test('paciente sem telefone: não pergunta nada e segue o fluxo', async () => {
    const alertas = capturarAlertas();
    let seguiu = false;
    await oferecerSms({ telefone: '', mensagem: 'teste', depois: () => (seguiu = true) });
    assert.equal(alertas.length, 0);
    assert.equal(seguiu, true);
  });
});
