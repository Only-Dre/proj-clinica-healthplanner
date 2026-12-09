import { conteudo, request } from './api';

// Consultas, especialidades e horários ficam no backend Spring (back/), na
// mesma API de médicos e pacientes: mesmo token, timeout e tratamento de 401.
// Os nomes "...Mock" ficaram da época do json-server, para não mexer nas telas.

const salvar = (colecao, item) =>
  item.id
    ? request(`/${colecao}/${item.id}`, { method: 'PUT', body: item })
    : request(`/${colecao}`, { method: 'POST', body: item });

// A API já devolve as listas ordenadas (consultas por data/hora,
// especialidades por nome, horários por médico).
// GET /consultas é paginado (10 por página por padrão); as telas precisam da agenda toda.
export const listarConsultas = (filtro = '') => request(`/consultas?size=1000${filtro}`).then(conteudo);
export const listarConsultasMock = () => listarConsultas();
export const salvarConsultaMock = (consulta) => salvar('consultas', consulta);
// Motivo: PACIENTE_DESISTIU, MEDICO_CANCELOU ou OUTROS (obrigatório na API)
export const excluirConsultaMock = (id, motivo = 'OUTROS') =>
  request(`/consultas/${id}`, { method: 'DELETE', body: { motivo } });

export const listarEspecialidades = () => request('/especialidades');
export const salvarEspecialidade = (especialidade) => salvar('especialidades', especialidade);
export const excluirEspecialidade = (id) => request(`/especialidades/${id}`, { method: 'DELETE' });

// O médico remarca uma consulta que ficou fora dos horários dele
export const remarcarConsulta = (id, data, hora) =>
  request(`/consultas/${id}/remarcar`, { method: 'PUT', body: { data, hora } });

// Horas já ocupadas do médico na data (sem dados de outros pacientes)
export const horariosOcupados = (medicoId, data) =>
  request(`/medicos/${medicoId}/horarios-ocupados?data=${data}`);

// Pedidos de consulta: o paciente pede ou desiste; a recepção aceita ou recusa
export const listarPedidos = () => request('/pedidos');
export const pedirConsulta = (pedido) => request('/pedidos', { method: 'POST', body: pedido });
export const desistirPedido = (id) => request(`/pedidos/${id}`, { method: 'DELETE' });
export const aceitarPedido = (id) => request(`/pedidos/${id}/aceitar`, { method: 'POST' });
export const recusarPedido = (id, motivoRecusa) =>
  request(`/pedidos/${id}/recusar`, { method: 'POST', body: { motivoRecusa } });

export const listarHorarios = () => request('/horarios');
export const salvarHorario = (horario) => salvar('horarios', horario);
export const excluirHorario = (id) => request(`/horarios/${id}`, { method: 'DELETE' });
