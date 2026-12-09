import BASE_URL from '../config/BaseURL';
import { useStorage } from '../hooks/useStorage';
import { apagarToken, lerToken } from './cofre';

// O token fica no cofre (cofre.js); aqui só o usuário logado, que não é segredo.
const { getItem, removeItem } = useStorage();

const criarErro = (status, mensagem) => {
  const erro = new Error(mensagem);
  erro.status = status;
  return erro;
};

// A API responde { mensagem } (regra de negócio das consultas), { erro } (demais)
// ou uma lista [{ campo, mensagem }] (validação de campos).
const mensagemDeErro = (dados) => {
  if (Array.isArray(dados)) return dados.map((e) => e.mensagem).filter(Boolean).join('\n');
  return dados?.mensagem || dados?.erro;
};

// Listas paginadas da API vêm como { content, page }; o app usa só o conteúdo.
export const conteudo = (resposta) => (Array.isArray(resposta) ? resposta : resposta?.content || []);

export const request = async (rota, { method = 'GET', body, timeoutMs = 8000 } = {}) => {
  const token = await lerToken();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const resposta = await fetch(`${BASE_URL}${rota}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (resposta.status === 204) return null;

    let dados = null;
    try {
      dados = await resposta.json();
    } catch (e) {}

    if (!resposta.ok) {
      if (resposta.status === 401 && rota !== '/login') {
        await apagarToken();
        throw criarErro(401, 'Sessão expirada. Faça login novamente.');
      }
      throw criarErro(resposta.status, mensagemDeErro(dados) || `Erro HTTP ${resposta.status}`);
    }

    return dados;
  } catch (e) {
    if (e.name === 'AbortError') {
      throw criarErro(0, 'Tempo limite de 8s excedido. Tente novamente.');
    }
    if (e.status === undefined) {
      throw criarErro(0, 'Não foi possível conectar ao servidor.');
    }
    throw e;
  } finally {
    clearTimeout(timeout);
  }
};

export const login = (email, senha) =>
  request('/login', { method: 'POST', body: { email, senha } });

// Encerra a sessão: avisa o servidor (se der) e sempre apaga o que está salvo
// no aparelho, para a biometria não reabrir uma sessão encerrada.
export const logout = async () => {
  try {
    await request('/logout', { method: 'POST' });
  } catch {
    // Sem rede o token continua válido no servidor até ele reiniciar.
  }
  await apagarToken();
  // Versões antigas guardavam o token no AsyncStorage: apaga se ainda existir.
  await removeItem('token');
  await removeItem('usuario');
};

// Usuário do último login: { id, nome, email, perfil, medicoId, pacienteId }.
// perfil é "recepcao", "medico" ou "paciente"; a API confere as permissões de novo.
export const usuarioSalvo = async () => {
  try {
    return JSON.parse((await getItem('usuario')) || 'null');
  } catch {
    return null;
  }
};

export const listarMedicos = () => request('/medicos');
export const definirValorConsulta = (medicoId, valorConsulta) =>
  request(`/medicos/${medicoId}/valor-consulta`, { method: 'PUT', body: { valorConsulta } });
export const salvarMedico = (medico) =>
  medico.id
    ? request(`/medicos/${medico.id}`, { method: 'PUT', body: medico })
    : request('/medicos', { method: 'POST', body: medico });
export const excluirMedico = (id) =>
  request(`/medicos/${id}`, { method: 'DELETE' });

export const listarPacientes = () => request('/pacientes');
export const salvarPaciente = (paciente) =>
  paciente.id
    ? request(`/pacientes/${paciente.id}`, { method: 'PUT', body: paciente })
    : request('/pacientes', { method: 'POST', body: paciente });
export const excluirPaciente = (id) =>
  request(`/pacientes/${id}`, { method: 'DELETE' });

export const sessaoExpirou = (e) => e?.status === 401;

export const irParaLogin = (navigation) =>
  navigation.reset({ index: 0, routes: [{ name: 'Login' }] });