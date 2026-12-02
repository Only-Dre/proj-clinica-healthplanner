// Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validarHorario } from './horarios.js';

const existentes = [
  { id: 1, medicoId: 1, diaSemana: 'Segunda-feira', horaInicio: '08:00', horaFim: '12:00' },
];
const novo = (extra) => ({ medicoId: '1', diaSemana: 'Segunda-feira', horaInicio: '13:00', horaFim: '17:00', ...extra });

test('horário válido passa', () => {
  assert.equal(validarHorario(novo(), existentes), '');
});

test('exige médico e formato HH:MM', () => {
  assert.match(validarHorario(novo({ medicoId: '' }), existentes), /médico/);
  assert.match(validarHorario(novo({ horaInicio: '8:00' }), existentes), /HH:MM/);
  assert.match(validarHorario(novo({ horaFim: '24:00' }), existentes), /HH:MM/);
});

test('fim precisa ser depois do início', () => {
  assert.match(validarHorario(novo({ horaInicio: '14:00', horaFim: '14:00' }), existentes), /depois/);
});

test('detecta sobreposição no mesmo médico e dia', () => {
  assert.match(validarHorario(novo({ horaInicio: '11:00', horaFim: '13:00' }), existentes), /Conflita/);
  // Encostar no fim não é conflito.
  assert.equal(validarHorario(novo({ horaInicio: '12:00', horaFim: '13:00' }), existentes), '');
  // Outro dia ou outro médico não conflita.
  assert.equal(validarHorario(novo({ horaInicio: '09:00', diaSemana: 'Terça-feira' }), existentes), '');
  assert.equal(validarHorario(novo({ horaInicio: '09:00', medicoId: '2' }), existentes), '');
});

test('editar o próprio horário não conflita com ele mesmo', () => {
  assert.equal(validarHorario({ ...existentes[0], horaFim: '11:00' }, existentes), '');
});
