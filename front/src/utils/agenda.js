// Monta a agenda de um médico: consultas de hoje em diante, em ordem de data e
// hora, agrupadas por dia (formato das seções do SectionList).

export const hojeISO = (agora = new Date()) => {
  const dois = (n) => String(n).padStart(2, '0');
  return `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;
};

export const cancelada = (consulta) => consulta.status === 'cancelada';

// Situação para mostrar ao usuário. "Realizada" não vem da API: é uma consulta
// agendada cujo horário já passou.
export const situacaoConsulta = (consulta, agora = new Date()) => {
  if (cancelada(consulta)) return 'Cancelada';
  const [ano, mes, dia] = consulta.data.split('-').map(Number);
  const [h, m] = consulta.hora.split(':').map(Number);
  return new Date(ano, mes - 1, dia, h, m) <= agora ? 'Realizada' : 'Agendada';
};

// Próximas (agendadas, da mais perto para a mais longe) e histórico
// (realizadas e canceladas, da mais recente para a mais antiga).
export const separarHistorico = (consultas, agora = new Date()) => {
  const ordem = (a, b) => a.data.localeCompare(b.data) || a.hora.localeCompare(b.hora);
  const proximas = consultas.filter((c) => situacaoConsulta(c, agora) === 'Agendada').sort(ordem);
  const historico = consultas
    .filter((c) => situacaoConsulta(c, agora) !== 'Agendada')
    .sort((a, b) => ordem(b, a));
  return { proximas, historico };
};

export const agendaDoMedico = (consultas, medicoId, hoje = hojeISO()) => {
  const doMedico = consultas
    .filter((c) => String(c.medicoId) === String(medicoId) && c.data >= hoje && !cancelada(c))
    .sort((a, b) => a.data.localeCompare(b.data) || a.hora.localeCompare(b.hora));

  const dias = [];
  for (const consulta of doMedico) {
    const ultimo = dias[dias.length - 1];
    if (ultimo?.title === consulta.data) ultimo.data.push(consulta);
    else dias.push({ title: consulta.data, data: [consulta] });
  }
  return dias;
};
