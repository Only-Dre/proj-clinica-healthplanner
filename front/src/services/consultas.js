import { request } from './api';

// Consultas, especialidades e horários ficam no backend Spring (back/), na
// mesma API de médicos e pacientes: mesmo token, timeout e tratamento de 401.
// Os nomes "...Mock" ficaram da época do json-server, para não mexer nas telas.

const salvar = (colecao, item) =>
  item.id
    ? request(`/${colecao}/${item.id}`, { method: 'PUT', body: item })
    : request(`/${colecao}`, { method: 'POST', body: item });

// A API já devolve as listas ordenadas (consultas por data/hora,
// especialidades por nome, horários por médico).
export const listarConsultasMock = () => request('/consultas');
export const salvarConsultaMock = (consulta) => salvar('consultas', consulta);
export const excluirConsultaMock = (id) => request(`/consultas/${id}`, { method: 'DELETE' });

export const listarEspecialidades = () => request('/especialidades');
export const salvarEspecialidade = (especialidade) => salvar('especialidades', especialidade);
export const excluirEspecialidade = (id) => request(`/especialidades/${id}`, { method: 'DELETE' });

export const listarHorarios = () => request('/horarios');
export const salvarHorario = (horario) => salvar('horarios', horario);
export const excluirHorario = (id) => request(`/horarios/${id}`, { method: 'DELETE' });
