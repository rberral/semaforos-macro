import { test } from 'node:test';
import assert from 'node:assert/strict';
import { colorAscendente, colorDescendente, peorColor, ajustarPorRegimen } from '../src/services/colores.js';
import { parametros } from './ayudas.js';

const p = parametros();

test('crédito: límites 3,5 y 4', () => {
  assert.equal(colorAscendente(3.49, p.credito), 'verde');
  assert.equal(colorAscendente(3.5, p.credito), 'ambar');
  assert.equal(colorAscendente(3.99, p.credito), 'ambar');
  assert.equal(colorAscendente(4, p.credito), 'rojo');
});

test('MOVE: límites 115 y 140', () => {
  assert.equal(colorAscendente(114.9, p.move), 'verde');
  assert.equal(colorAscendente(115, p.move), 'ambar');
  assert.equal(colorAscendente(139.9, p.move), 'ambar');
  assert.equal(colorAscendente(140, p.move), 'rojo');
});

test('bono a 10 años: límites 4 y 5', () => {
  assert.equal(colorAscendente(3.99, p.bono10), 'verde');
  assert.equal(colorAscendente(4, p.bono10), 'ambar');
  assert.equal(colorAscendente(5, p.bono10), 'rojo');
});

test('amplitud S5FI/S5TH: 50 es verde, por debajo ámbar, rojo opcional', () => {
  assert.equal(colorDescendente(50, p.s5fi), 'verde');
  assert.equal(colorDescendente(49.9, p.s5fi), 'ambar');
  assert.equal(colorDescendente(5, p.s5fi), 'ambar');
  assert.equal(colorDescendente(15, { verdeDesde: 50, rojoPorDebajo: 20 }), 'rojo');
});

test('peorColor ignora el gris', () => {
  assert.equal(peorColor(['verde', 'rojo', 'gris']), 'rojo');
  assert.equal(peorColor(['verde', 'ambar']), 'ambar');
  assert.equal(peorColor(['gris', 'gris']), 'gris');
  assert.equal(peorColor([]), 'gris');
});

test('régimen Fed: solo el verde pasa a ámbar con la Fed subiendo y el ajuste activo', () => {
  const sube = { regimen: 'subiendo', ajustar: true };
  assert.deepEqual(ajustarPorRegimen('verde', sube), { color: 'ambar', ajustado: true });
  assert.deepEqual(ajustarPorRegimen('rojo', sube), { color: 'rojo', ajustado: false });
  assert.deepEqual(ajustarPorRegimen('verde', { regimen: 'neutral', ajustar: true }), { color: 'verde', ajustado: false });
  assert.deepEqual(ajustarPorRegimen('verde', { regimen: 'subiendo', ajustar: false }), { color: 'verde', ajustado: false });
});
