// Datas e horários para os seletores de toque (sem React, para testar com node --test).
// Datas trafegam como texto AAAA-MM-DD e horas como HH:MM, igual à API.
import { DIAS } from './horarios.js';

const dois = (n) => String(n).padStart(2, '0');
const SEMANA_ABREV = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_COMPLETOS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

// Consultas podem ser marcadas até 1 ano à frente (a API confere o mesmo limite).
export const DIAS_AGENDAMENTO = 366;

// '2026-12-15' -> '2026-12'
export const mesDe = (iso) => iso.slice(0, 7);

// Meses (AAAA-MM) cobertos por uma lista de datas, em ordem.
export const mesesDe = (dias) => [...new Set(dias.map(mesDe))];

// '2026-12' -> 'dezembro de 2026'
export const rotuloMes = (mes) => {
  const [ano, m] = mes.split('-').map(Number);
  return `${MESES_COMPLETOS[m - 1]} de ${ano}`;
};

export const paraISO = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;

export const deISO = (iso) => {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return new Date(ano, mes - 1, dia);
};

const horaAtual = (agora) => `${dois(agora.getHours())}:${dois(agora.getMinutes())}`;

// "Segunda-feira" etc., no mesmo formato dos horários de atendimento.
export const diaSemanaDe = (iso) => DIAS[(deISO(iso).getDay() + 6) % 7];

// 15/12/2026
export const formatarData = (iso) => {
  if (!iso) return '';
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
};

// { semana: 'Ter', dia: '15', mes: 'dez' } para o chip do calendário
export const rotuloDia = (iso) => {
  const d = deISO(iso);
  return { semana: SEMANA_ABREV[d.getDay()], dia: String(d.getDate()), mes: MESES[d.getMonth()] };
};

// Hoje e os próximos dias, em ordem.
export const proximosDias = (quantidade, hoje = new Date()) =>
  Array.from({ length: quantidade }, (_, i) =>
    paraISO(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + i)),
  );

const emMinutos = (hora) => {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
};
const deMinutos = (total) => `${dois(Math.floor(total / 60))}:${dois(total % 60)}`;

// Horas de `inicio` até `fim` de `passo` em `passo` minutos. Com incluirFim=false
// o último horário é o que ainda cabe antes do fim (para consultas).
export const gerarHorarios = (inicio, fim, passo = 30, incluirFim = true) => {
  const lista = [];
  const ultimo = emMinutos(fim) - (incluirFim ? 0 : 1);
  for (let m = emMinutos(inicio); m <= ultimo; m += passo) lista.push(deMinutos(m));
  return lista;
};

// Garante que um valor já salvo (ex.: 08:15) apareça entre as opções.
export const comValorAtual = (opcoes, valor) =>
  valor && !opcoes.includes(valor) ? [...opcoes, valor].sort() : opcoes;

export const EXPEDIENTE_PADRAO = { inicio: '07:00', fim: '20:00' };

// Horários que podem ser escolhidos para uma consulta do médico na data.
// Usa os horários de atendimento do dia; se o médico não atende nesse dia,
// oferece o expediente padrão e avisa com dentroDoAtendimento = false.
// Com somenteAtendimento (pedido do paciente, remarcação do médico), um dia
// sem atendimento não tem opções.
export const horariosParaConsulta = ({
  data,
  medicoId,
  horarios = [],
  consultas = [],
  consultaId,
  agora = new Date(),
  passo = 30,
  somenteAtendimento = false,
}) => {
  const dia = diaSemanaDe(data);
  const atendimento = horarios
    .filter((h) => String(h.medicoId) === String(medicoId) && h.diaSemana === dia)
    .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));

  const faixas = atendimento.length
    ? atendimento.map((h) => [h.horaInicio, h.horaFim])
    : somenteAtendimento
      ? []
      : [[EXPEDIENTE_PADRAO.inicio, EXPEDIENTE_PADRAO.fim]];
  const horas = [...new Set(faixas.flatMap(([ini, fim]) => gerarHorarios(ini, fim, passo, false)))].sort();

  const ocupadas = new Set(
    consultas
      .filter(
        (c) =>
          String(c.medicoId) === String(medicoId) &&
          c.data === data &&
          c.status !== 'cancelada' &&
          // Só ignora a própria consulta em edição; horas ocupadas sem id contam sempre
          (consultaId === undefined || String(c.id) !== String(consultaId)),
      )
      .map((c) => c.hora),
  );
  const hoje = paraISO(agora);
  const agoraHHMM = horaAtual(agora);

  return {
    dentroDoAtendimento: atendimento.length > 0,
    atendimento: atendimento.map((h) => `${h.horaInicio}–${h.horaFim}`),
    opcoes: horas.map((hora) => ({
      hora,
      ocupado: ocupadas.has(hora),
      passou: data < hoje || (data === hoje && hora <= agoraHHMM),
    })),
  };
};

// Datas (AAAA-MM-DD) entre `dias` em que o médico tem horário de atendimento.
export const diasDeAtendimento = (dias, medicoId, horarios = []) => {
  const semana = new Set(
    horarios.filter((h) => String(h.medicoId) === String(medicoId)).map((h) => h.diaSemana),
  );
  return new Set(dias.filter((d) => semana.has(diaSemanaDe(d))));
};
