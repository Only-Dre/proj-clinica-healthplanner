// Cliente para serviços de terceiros (Aula 05), separado do api.js de propósito:
// - nunca envia o token da clínica (ele só vale para a nossa API);
// - não usa BASE_URL: cada chamada informa a URL completa, sempre em HTTPS;
// - não trata 401 como "sessão expirada", porque isso não vale para terceiros.
// Mesmas garantias de tempo e mensagem do api.js: timeout e erro em português.

const criarErro = (tipo, mensagem) => {
  const erro = new Error(mensagem);
  erro.tipo = tipo; // 'rede' | 'timeout' | 'http' | 'resposta'
  return erro;
};

export const getJsonExterno = async (url, { servico = 'O serviço externo', timeoutMs = 8000 } = {}) => {
  if (!url.startsWith('https://')) {
    throw criarErro('rede', `${servico} precisa ser acessado por HTTPS.`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  let resposta;
  try {
    resposta = await fetch(url, { headers: { Accept: 'application/json' }, signal: controller.signal });
  } catch (e) {
    if (e.name === 'AbortError') {
      throw criarErro('timeout', `${servico} não respondeu em ${timeoutMs / 1000}s. Tente novamente.`);
    }
    throw criarErro('rede', `Não foi possível falar com ${servico.toLowerCase()}. Verifique sua conexão.`);
  } finally {
    clearTimeout(timeout);
  }

  if (!resposta.ok) {
    throw criarErro('http', `${servico} está indisponível no momento (HTTP ${resposta.status}).`);
  }

  try {
    return await resposta.json();
  } catch {
    throw criarErro('resposta', `${servico} retornou uma resposta inválida.`);
  }
};
