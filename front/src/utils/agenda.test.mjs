// Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  agendaDoMedico,
  consultasARemarcar,
  hojeISO,
  separarHistorico,
  situacaoConsulta,
  situacaoPedido,
} from './agenda.js';

test('hojeISO usa a data local com zeros à esquerda', () => {
  assert.equal(hojeISO(new Date(2027, 0, 5, 23, 59)), '2027-01-05');
});

test('agenda filtra o médico, descarta o passado, ordena e agrupa por dia', () => {
  const consultas = [
    { id: 1, medicoId: 1, data: '2027-01-10', hora: '15:00' },
    { id: 2, medicoId: 1, data: '2027-01-10', hora: '09:00' },
    { id: 3, medicoId: 2, data: '2027-01-10', hora: '10:00' },
    { id: 4, medicoId: '1', data: '2027-01-08', hora: '08:00' },
    { id: 5, medicoId: 1, data: '2027-01-01', hora: '08:00' },
  ];
  const agenda = agendaDoMedico(consultas, 1, '2027-01-05');
  assert.deepEqual(
    agenda.map((d) => [d.title, d.data.map((c) => c.id)]),
    [
      ['2027-01-08', [4]],
      ['2027-01-10', [2, 1]],
    ],
  );
});

test('consulta de hoje ainda aparece', () => {
  const agenda = agendaDoMedico([{ id: 1, medicoId: 1, data: '2027-01-05', hora: '08:00' }], 1, '2027-01-05');
  assert.equal(agenda.length, 1);
});

test('agenda não mostra consultas canceladas', () => {
  const agenda = agendaDoMedico(
    [{ id: 1, medicoId: 1, data: '2027-01-08', hora: '08:00', status: 'cancelada' }],
    1,
    '2027-01-05',
  );
  assert.equal(agenda.length, 0);
});

test('situação: agendada, realizada (já passou) ou cancelada', () => {
  const agora = new Date(2027, 0, 10, 12, 0);
  assert.equal(situacaoConsulta({ data: '2027-01-10', hora: '12:30' }, agora), 'Agendada');
  assert.equal(situacaoConsulta({ data: '2027-01-10', hora: '11:30' }, agora), 'Realizada');
  assert.equal(situacaoConsulta({ data: '2027-02-01', hora: '08:00', status: 'cancelada' }, agora), 'Cancelada');
});

test('separa próximas (mais perto primeiro) e histórico (mais recente primeiro)', () => {
  const agora = new Date(2027, 0, 10, 12, 0);
  const { proximas, historico } = separarHistorico(
    [
      { id: 1, data: '2027-01-20', hora: '08:00' },
      { id: 2, data: '2027-01-11', hora: '08:00' },
      { id: 3, data: '2027-01-02', hora: '08:00' },
      { id: 4, data: '2027-01-09', hora: '08:00' },
      { id: 5, data: '2027-01-30', hora: '08:00', status: 'cancelada' },
    ],
    agora,
  );
  assert.deepEqual(proximas.map((c) => c.id), [2, 1]);
  assert.deepEqual(historico.map((c) => c.id), [5, 4, 3]);
});

test('consulta futura fora dos novos horários do médico fica "A remarcar" e continua nas próximas', () => {
  const agora = new Date(2027, 0, 10, 12, 0);
  const consultas = [
    { id: 1, data: '2027-01-12', hora: '09:00', precisaRemarcar: true },
    { id: 2, data: '2027-01-11', hora: '09:00', precisaRemarcar: false },
    { id: 3, data: '2027-01-05', hora: '09:00', precisaRemarcar: true },
  ];
  assert.equal(situacaoConsulta(consultas[0], agora), 'A remarcar');
  assert.equal(situacaoConsulta(consultas[2], agora), 'Realizada');
  assert.deepEqual(consultasARemarcar(consultas, agora).map((c) => c.id), [1]);
  assert.deepEqual(separarHistorico(consultas, agora).proximas.map((c) => c.id), [2, 1]);
});

test('rótulo do pedido de consulta', () => {
  assert.equal(situacaoPedido({ status: 'pendente' }), 'Aguardando recepção');
  assert.equal(situacaoPedido({ status: 'recusado' }), 'Recusado');
  assert.equal(situacaoPedido({ status: 'cancelado' }), 'Desistiu');
});
