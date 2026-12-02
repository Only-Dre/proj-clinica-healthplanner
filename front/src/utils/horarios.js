// Regras dos horários de atendimento (sem React, para poder testar com node --test).

export const DIAS = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
  'Domingo',
];

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

// Retorna a mensagem de erro do horário, ou '' se estiver válido.
export const validarHorario = (horario, existentes) => {
  if (!horario.medicoId) return 'Escolha o médico.';
  if (!HORA.test(horario.horaInicio) || !HORA.test(horario.horaFim)) {
    return 'Informe início e fim no formato HH:MM (ex.: 08:00).';
  }
  if (horario.horaFim <= horario.horaInicio) return 'O fim precisa ser depois do início.';
  const conflito = existentes.find(
    (h) =>
      h.id !== horario.id &&
      String(h.medicoId) === String(horario.medicoId) &&
      h.diaSemana === horario.diaSemana &&
      horario.horaInicio < h.horaFim &&
      h.horaInicio < horario.horaFim,
  );
  return conflito
    ? `Conflita com ${conflito.diaSemana}, ${conflito.horaInicio}–${conflito.horaFim}.`
    : '';
};
