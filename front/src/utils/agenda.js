// Monta a agenda de um médico: consultas de hoje em diante, em ordem de data e
// hora, agrupadas por dia (formato das seções do SectionList).

export const hojeISO = (agora = new Date()) => {
  const dois = (n) => String(n).padStart(2, '0');
  return `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;
};

export const agendaDoMedico = (consultas, medicoId, hoje = hojeISO()) => {
  const doMedico = consultas
    .filter((c) => String(c.medicoId) === String(medicoId) && c.data >= hoje)
    .sort((a, b) => a.data.localeCompare(b.data) || a.hora.localeCompare(b.hora));

  const dias = [];
  for (const consulta of doMedico) {
    const ultimo = dias[dias.length - 1];
    if (ultimo?.title === consulta.data) ultimo.data.push(consulta);
    else dias.push({ title: consulta.data, data: [consulta] });
  }
  return dias;
};
