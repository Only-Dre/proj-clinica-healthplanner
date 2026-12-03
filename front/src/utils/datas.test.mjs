// Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  comValorAtual,
  DIAS_AGENDAMENTO,
  mesDe,
  mesesDe,
  rotuloMes,
  diaSemanaDe,
  diasDeAtendimento,
  formatarData,
  gerarHorarios,
  horariosParaConsulta,
  proximosDias,
  rotuloDia,
} from './datas.js';

const horarios = [
  { id: 1, medicoId: 1, diaSemana: 'Segunda-feira', horaInicio: '08:00', horaFim: '10:00' },
  { id: 2, medicoId: 2, diaSemana: 'Terça-feira', horaInicio: '09:00', horaFim: '13:00' },
];

test('converte e descreve datas', () => {
  assert.equal(diaSemanaDe('2026-12-14'), 'Segunda-feira');
  assert.equal(diaSemanaDe('2026-12-20'), 'Domingo');
  assert.equal(formatarData('2026-12-15'), '15/12/2026');
  assert.deepEqual(rotuloDia('2026-12-15'), { semana: 'Ter', dia: '15', mes: 'dez' });
});

test('próximos dias atravessam a virada de mês e de ano', () => {
  assert.deepEqual(proximosDias(3, new Date(2026, 11, 31)), ['2026-12-31', '2027-01-01', '2027-01-02']);
});

test('um ano de agendamento cobre 13 meses e termina um ano depois', () => {
  const dias = proximosDias(DIAS_AGENDAMENTO, new Date(2026, 11, 2));
  assert.equal(dias.at(-1), '2027-12-02');
  const meses = mesesDe(dias);
  assert.equal(meses.length, 13);
  assert.equal(meses[0], '2026-12');
  assert.equal(meses.at(-1), '2027-12');
  assert.equal(mesDe('2027-03-09'), '2027-03');
  assert.equal(rotuloMes('2027-03'), 'março de 2027');
});

test('gera horários com e sem o fim', () => {
  assert.deepEqual(gerarHorarios('08:00', '09:30'), ['08:00', '08:30', '09:00', '09:30']);
  assert.deepEqual(gerarHorarios('08:00', '09:30', 30, false), ['08:00', '08:30', '09:00']);
});

test('mantém um valor salvo fora da grade', () => {
  assert.deepEqual(comValorAtual(['08:00', '08:30'], '08:15'), ['08:00', '08:15', '08:30']);
  assert.deepEqual(comValorAtual(['08:00'], '08:00'), ['08:00']);
});

test('usa o horário de atendimento e marca ocupados e passados', () => {
  const r = horariosParaConsulta({
    data: '2026-12-14',
    medicoId: 1,
    horarios,
    consultas: [
      { id: 9, medicoId: 1, data: '2026-12-14', hora: '08:30' },
      { id: 10, medicoId: 2, data: '2026-12-14', hora: '09:00' },
    ],
    agora: new Date(2026, 11, 14, 8, 10),
  });
  assert.equal(r.dentroDoAtendimento, true);
  assert.deepEqual(r.atendimento, ['08:00–10:00']);
  assert.deepEqual(r.opcoes, [
    { hora: '08:00', ocupado: false, passou: true },
    { hora: '08:30', ocupado: true, passou: false },
    { hora: '09:00', ocupado: false, passou: false },
    { hora: '09:30', ocupado: false, passou: false },
  ]);
});

test('a própria consulta em edição não ocupa o horário', () => {
  const r = horariosParaConsulta({
    data: '2026-12-14',
    medicoId: 1,
    horarios,
    consultas: [{ id: 9, medicoId: 1, data: '2026-12-14', hora: '08:30' }],
    consultaId: 9,
    agora: new Date(2026, 11, 1),
  });
  assert.equal(r.opcoes.find((o) => o.hora === '08:30').ocupado, false);
});

test('fora do atendimento oferece o expediente padrão', () => {
  const r = horariosParaConsulta({ data: '2026-12-16', medicoId: 1, horarios, agora: new Date(2026, 11, 1) });
  assert.equal(r.dentroDoAtendimento, false);
  assert.equal(r.opcoes[0].hora, '07:00');
  assert.equal(r.opcoes.at(-1).hora, '19:30');
});

test('marca os dias em que o médico atende', () => {
  const dias = proximosDias(7, new Date(2026, 11, 14));
  assert.deepEqual([...diasDeAtendimento(dias, 1, horarios)], ['2026-12-14']);
});

test('somente atendimento: dia sem atendimento não tem horários', () => {
  const r = horariosParaConsulta({
    data: '2026-12-16',
    medicoId: 1,
    horarios,
    agora: new Date(2026, 11, 1),
    somenteAtendimento: true,
  });
  assert.deepEqual(r.opcoes, []);
});

test('consulta cancelada não ocupa o horário', () => {
  const r = horariosParaConsulta({
    data: '2026-12-14',
    medicoId: 1,
    horarios,
    consultas: [{ id: 9, medicoId: 1, data: '2026-12-14', hora: '08:30', status: 'cancelada' }],
    agora: new Date(2026, 11, 1),
  });
  assert.equal(r.opcoes.find((o) => o.hora === '08:30').ocupado, false);
});

test('horas ocupadas sem id (pedido do paciente, remarcação) também bloqueiam o horário', () => {
  const r = horariosParaConsulta({
    data: '2026-12-14',
    medicoId: '1',
    horarios,
    consultas: [{ medicoId: '1', data: '2026-12-14', hora: '09:00' }],
    agora: new Date(2026, 11, 1),
    somenteAtendimento: true,
  });
  assert.equal(r.opcoes.find((o) => o.hora === '09:00').ocupado, true);
});
