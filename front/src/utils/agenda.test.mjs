// Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { agendaDoMedico, hojeISO } from './agenda.js';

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
