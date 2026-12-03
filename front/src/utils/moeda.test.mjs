// Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatarMoeda, lerValor } from './moeda.js';

test('formata em reais com milhar e centavos', () => {
  assert.equal(formatarMoeda(250), 'R$ 250,00');
  assert.equal(formatarMoeda(275.5), 'R$ 275,50');
  assert.equal(formatarMoeda('1250.00'), 'R$ 1.250,00');
  assert.equal(formatarMoeda(null), 'Valor não definido');
});

test('lê o valor digitado em vários formatos', () => {
  assert.equal(lerValor('250'), 250);
  assert.equal(lerValor('250,5'), 250.5);
  assert.equal(lerValor('1.250,00'), 1250);
  assert.equal(lerValor('R$ 90'), 90);
  assert.equal(lerValor('0'), null);
  assert.equal(lerValor('abc'), null);
  assert.equal(lerValor('12,345'), null);
});
