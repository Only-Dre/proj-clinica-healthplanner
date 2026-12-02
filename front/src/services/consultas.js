import Constants from 'expo-constants';

const PORTA_MOCK = 3000;
const obterBaseUrl = () => {
  // EXPO_PUBLIC_CONSULTAS_URL (ver .env.example) tem prioridade; obrigatória no APK.
  if (process.env.EXPO_PUBLIC_CONSULTAS_URL) return process.env.EXPO_PUBLIC_CONSULTAS_URL;
  const hostUri = Constants.expoConfig?.hostUri;
  const host = hostUri?.split(':')[0] || 'localhost';
  return `http://${host}:${PORTA_MOCK}`;
};

const requisitar = async (rota, opcoes = {}) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  let resposta;
  try {
    resposta = await fetch(`${obterBaseUrl()}${rota}`, {
      ...opcoes,
      headers: {
        'Content-Type': 'application/json',
        ...opcoes.headers,
      },
      signal: controller.signal,
    });
  } catch (erro) {
    if (erro.name === 'AbortError') {
      throw new Error('A conexão com o servidor da agenda (porta 3000) excedeu o tempo limite.');
    }
    throw new Error('Não foi possível conectar ao mock server na porta 3000.');
  } finally {
    clearTimeout(timeout);
  }

  if (!resposta.ok) {
    throw new Error(`Erro HTTP ${resposta.status} ao acessar o servidor da agenda.`);
  }
  if (resposta.status === 204) return null;

  try {
    return await resposta.json();
  } catch {
    throw new Error('O servidor da agenda retornou uma resposta inválida.');
  }
};

export const listarConsultasMock = () =>
  requisitar('/consultas?_sort=data&_order=asc');

export const salvarConsultaMock = (consulta) =>
  consulta.id
    ? requisitar(`/consultas/${consulta.id}`, {
        method: 'PUT',
        body: JSON.stringify(consulta),
      })
    : requisitar('/consultas', {
        method: 'POST',
        body: JSON.stringify(consulta),
      });

export const excluirConsultaMock = (id) =>
  requisitar(`/consultas/${id}`, { method: 'DELETE' });

// Especialidades e horários de atendimento ficam no mesmo json-server
// (coleções "especialidades" e "horarios" de db_clinica.json).
const salvar = (colecao, item) =>
  item.id
    ? requisitar(`/${colecao}/${item.id}`, { method: 'PUT', body: JSON.stringify(item) })
    : requisitar(`/${colecao}`, { method: 'POST', body: JSON.stringify(item) });

export const listarEspecialidades = () => requisitar('/especialidades?_sort=nome&_order=asc');
export const salvarEspecialidade = (especialidade) => salvar('especialidades', especialidade);
export const excluirEspecialidade = (id) => requisitar(`/especialidades/${id}`, { method: 'DELETE' });

export const listarHorarios = () => requisitar('/horarios?_sort=medicoId&_order=asc');
export const salvarHorario = (horario) => salvar('horarios', horario);
export const excluirHorario = (id) => requisitar(`/horarios/${id}`, { method: 'DELETE' });
