import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluarLuces } from '../src/services/evaluador.js';
import { rellenar, explicarLuz } from '../src/services/explicaciones.js';
import { EXPLICACIONES } from '../config/explicaciones.js';
import { LUCES } from '../src/models/luces.js';
import { parametros, semanal, rampa, mensual, HOY } from './ayudas.js';

const ok = (extra) => ({ estado: 'ok', fecha: '2026-12-11', ...extra });
const luz = (luces, id) => luces.find((l) => l.id === id);
const evaluar = (indicadores, manual = {}, cambios = {}) =>
  evaluarLuces({ datos: { indicadores }, manual, parametros: { ...parametros(), ...cambios }, hoy: HOY });

// Un conjunto de datos por motivo: cada uno devuelve [luzId, indicadores, manual?, parámetros?].
const sectoresDe = (r) => Object.fromEntries(Object.entries(r).map(([s, pct]) => [s, [...Array(30).fill(100), 100 * (1 + pct / 100)]]));
const sinRojo = { bancos: { ...parametros().bancos, nivelRojo: null }, amplitud: { ...parametros().amplitud } };
const tend = (id, cierres, extra = {}) => [id, { [id]: ok({ semanal: semanal(cierres) }) }, {}, { [id]: { ...sinRojo[id] ?? parametros()[id], ...extra } }];

const ESCENARIOS = [
  ['credito', { credito: ok({ valor: 3.1 }) }],
  ['credito', { credito: ok({ valor: 3.7 }) }],
  ['credito', { credito: ok({ valor: 4.5 }) }],
  ['move', { move: ok({ valor: 100 }) }],
  ['move', { move: ok({ valor: 120 }) }],
  ['move', { move: ok({ valor: 150 }) }],
  ['bono10', { bono10: ok({ valor: 3.9 }) }],
  ['bono10', { bono10: ok({ valor: 4.5 }) }],
  ['bono10', { bono10: ok({ valor: 5.2 }) }],
  ...['bancos', 'amplitud'].flatMap((id) => [
    tend(id, rampa(100, 200, 60), { exigirPendientePositiva: true, semanasEstructura: 8, nivelRojo: null }),
    tend(id, [...rampa(100, 100, 59), 101], { nivelRojo: null }),
    tend(id, [...rampa(100, 300, 55), 290, 280, 285, 288, 270], { nivelRojo: null, semanasEstructura: 8 }),
    tend(id, [...rampa(300, 200, 59), 260], { nivelRojo: null, semanasEstructura: 0, exigirPendientePositiva: true, semanasPendiente: 4 }),
    tend(id, [...rampa(200, 200, 59), 150.5], { nivelRojo: null }),
    tend(id, rampa(100, 140, 60), { nivelRojo: 150 }),
  ]),
  ['s5fi', { s5fi: ok({ valor: 60, validos: 500 }) }],
  ['s5fi', { s5fi: ok({ valor: 40, validos: 500 }) }],
  ['s5fi', { s5fi: ok({ valor: 20, validos: 500 }) }, {}, { s5fi: { verdeDesde: 50, rojoPorDebajo: 30 } }],
  ['s5th', { s5th: ok({ valor: 60, validos: 500 }) }],
  ['s5th', { s5th: ok({ valor: 40, validos: 500 }) }],
  ['s5th', { s5th: ok({ valor: 20, validos: 500 }) }, {}, { s5th: { verdeDesde: 50, rojoPorDebajo: 30 } }],
  // sectores: líderes (verde/ámbar/rojo) y ratio (verde/ámbar/rojo)
  ...[
    [{ XLK: 9, XLY: 8, XLE: 7, XLP: 1, XLU: 0 }, 'lideres'],
    [{ XLK: 9, XLY: 8, XLP: 7, XLE: 1, XLU: 0 }, 'lideres'],
    [{ XLK: 9, XLP: 8, XLU: 7, XLY: 1, XLE: 0 }, 'lideres'],
  ].map(([r, modo]) => ['sectores', { sectores: ok({ series: sectoresDe(r) }) }, {}, { sectores: { ...parametros().sectores, modo } }]),
  ...[
    [Array(30).fill(100).concat(110), Array(31).fill(100)], // ratio sube y sobre la media
    [Array(31).fill(100), Array(31).fill(100)], // plano
    [Array(30).fill(100).concat(90), Array(31).fill(100)], // cae y bajo la media
  ].map(([XLY, XLP]) => ['sectores', { sectores: ok({ series: { XLY, XLP } }) }, {}, { sectores: { ...parametros().sectores, modo: 'ratio', diasMediaRatio: 20 } }]),
  ['ocde', { ocde: ok({ fecha: '2026-10-01', serie: mensual([99.5, 99.7, 99.9]) }) }],
  ['ocde', { ocde: ok({ fecha: '2026-10-01', serie: mensual([99.5, 99.55, 99.6]) }) }],
  ['ocde', { ocde: ok({ fecha: '2026-10-01', serie: mensual([99.9, 99.7, 99.5]) }) }],
  ['ocde', { ocde: { estado: 'error' } }, { ocde: { variacion: -0.4, fecha: '2026-12-11' } }],
  ['factset', {}, { factset: { crecimiento: 8, fecha: '2026-12-11' } }],
  ['factset', {}, { factset: { crecimiento: 2, fecha: '2026-12-11' } }],
  ['factset', {}, { factset: { crecimiento: -3, fecha: '2026-12-11' } }],
  ['ism', { ism: ok({ fecha: '2026-12-03', manufacturas: { valor: 55.4 }, servicios: { valor: 55.8 } }) }],
  ['ism', { ism: ok({ fecha: '2026-12-03', manufacturas: { valor: 48 }, servicios: { valor: 49 } }) }],
  ...[
    [mensual([4.2, 4.2, 4.1, 4.1]), 'paro-verde'],
    [mensual([4.1, 4.1, 4.2, 4.4]), 'paro-ambar'],
    [mensual([4.1, 4.3, 4.5, 4.6]), 'paro-rojo'],
  ].flatMap(([paro]) => [
    ['empleo', { empleo: ok({ fecha: '2026-10-01', paro, nfp: mensual([158000, 158165]) }), nfpConsenso: ok({ fecha: '2026-12-04', real: 165, consenso: 65 }) }],
    ['empleo', { empleo: ok({ fecha: '2026-10-01', paro, nfp: mensual([158000, 158165]) }), nfpConsenso: ok({ fecha: '2026-12-04', real: -6, consenso: 90 }) }],
    ['empleo', { empleo: ok({ fecha: '2026-10-01', paro, nfp: mensual([158000, 158165]) }) }],
  ]),
];

test('cada motivo de cada regla tiene su texto y no queda ningún hueco sin rellenar', () => {
  const vistos = {};
  for (const [id, indicadores, manual = {}, cambios = {}] of ESCENARIOS) {
    const resultado = luz(evaluar(indicadores, manual, { ...cambios, regimenFed: { regimen: 'neutral', ajustar: false } }), id);
    assert.ok(resultado.motivos.length > 0, `${id}: sin motivos (${resultado.texto})`);
    assert.ok(resultado.explicacion.length > 30, `${id}: explicación vacía`);
    assert.doesNotMatch(resultado.explicacion, /[{}]|undefined|NaN|—/, `${id}: ${resultado.explicacion}`);
    (vistos[id] ??= new Set());
    resultado.motivos.forEach((m) => vistos[id].add(m));
  }
  for (const [id, plantillas] of Object.entries(EXPLICACIONES)) {
    assert.deepEqual([...(vistos[id] ?? [])].sort(), Object.keys(plantillas).sort(), `textos sin usar o sin escribir en ${id}`);
  }
});

test('la explicación cuenta la causa con los valores reales', () => {
  const l = luz(evaluar({ credito: ok({ valor: 4.5 }) }), 'credito');
  assert.match(l.explicacion, /4,5 puntos/);
  assert.match(l.explicacion, /desde 4 o más/);
  const sin = evaluar({ bancos: ok({ semanal: semanal(rampa(100, 140, 60)) }) });
  assert.match(luz(sin, 'bancos').explicacion, /nivel rojo fijado \(150\)/);
});

test('explica el ajuste de régimen, el color fijado a mano, el dato antiguo y la falta de datos', () => {
  const ajustado = luz(evaluar({}, { factset: { crecimiento: 8, fecha: '2026-12-11' } }), 'factset');
  assert.equal(ajustado.color, 'ambar');
  assert.match(ajustado.explicacion, /Fed subiendo tipos/);
  assert.match(ajustado.explicacion, /\(verde\)/);

  const forzado = luz(evaluar({ move: ok({ valor: 100 }) }, { move: { colorForzado: 'rojo' } }), 'move');
  assert.match(forzado.explicacion, /fijado el usuario a mano/);

  const antiguo = luz(evaluar({ move: ok({ valor: 100, fecha: '2026-11-01' }) }), 'move');
  assert.equal(antiguo.color, 'gris');
  assert.match(antiguo.explicacion, /2026-11-01.*límite de 5 días/);

  const sinDatos = luz(evaluar({ move: { estado: 'error', error: 'HTTP 403' } }), 'move');
  assert.match(sinDatos.explicacion, /falta información: Sin datos: HTTP 403/);
});

test('rellenar: números con coma, textos tal cual y huecos marcados', () => {
  assert.equal(rellenar('{a} y {b} y {c}', { a: 3.5, b: '+1,2' }), '3,5 y +1,2 y —');
  assert.equal(rellenar('{a}', { a: 3.6789 }), '3,68');
  assert.equal(explicarLuz('luz-inexistente', [{ motivo: 'x', valores: {} }]), '');
});

test('todas las luces tienen textos de explicación', () => {
  assert.deepEqual(Object.keys(EXPLICACIONES).sort(), LUCES.map((l) => l.id).sort());
});
