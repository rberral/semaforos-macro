import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluarLuces } from '../src/services/evaluador.js';
import { parametros, semanal, rampa, mensual, HOY } from './ayudas.js';

const ok = (extra) => ({ estado: 'ok', fecha: '2026-12-11', ...extra });

function datosBase() {
  return {
    indicadores: {
      credito: ok({ valor: 3.1 }),
      move: ok({ valor: 100 }),
      bono10: ok({ valor: 4.5 }),
      bancos: ok({ semanal: semanal(rampa(120, 200, 60)) }),
      amplitud: ok({ semanal: semanal(rampa(100, 200, 60)) }),
      s5fi: ok({ valor: 60, validos: 500 }),
      s5th: ok({ valor: 40, validos: 500 }),
      sectores: ok({
        series: {
          XLK: [...Array(30).fill(100), 110],
          XLY: [...Array(30).fill(100), 108],
          XLE: [...Array(30).fill(100), 107],
          XLP: Array(31).fill(100),
        },
      }),
      ocde: ok({ fecha: '2026-10-01', serie: mensual([99.5, 99.7, 99.9]) }),
      empleo: ok({
        fecha: '2026-10-01',
        paro: mensual([4.2, 4.2, 4.1, 4.1]),
        nfp: mensual([158000, 158165]),
      }),
    },
  };
}

const evaluar = (datos, manual = {}, parcial = {}) =>
  evaluarLuces({ datos, manual, parametros: { ...parametros(), ...parcial }, hoy: HOY });
const luz = (luces, id) => luces.find((l) => l.id === id);

test('devuelve las 12 luces en orden', () => {
  const luces = evaluar(datosBase());
  assert.deepEqual(
    luces.map((l) => l.numero),
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11a', '11b'],
  );
});

test('colores de las luces automáticas con datos de ejemplo', () => {
  const luces = evaluar(datosBase());
  assert.equal(luz(luces, 'credito').color, 'verde');
  assert.equal(luz(luces, 'move').color, 'verde');
  assert.equal(luz(luces, 'bono10').color, 'ambar');
  assert.equal(luz(luces, 's5fi').color, 'verde');
  assert.equal(luz(luces, 's5th').color, 'ambar');
  assert.equal(luz(luces, 'sectores').color, 'verde');
  assert.equal(luz(luces, 'ocde').color, 'verde');
});

test('sin datos o con error de descarga: gris con el motivo', () => {
  const datos = datosBase();
  datos.indicadores.move = { estado: 'error', error: 'HTTP 429' };
  delete datos.indicadores.credito;
  const luces = evaluar(datos);
  assert.equal(luz(luces, 'move').color, 'gris');
  assert.match(luz(luces, 'move').texto, /HTTP 429/);
  assert.equal(luz(luces, 'credito').color, 'gris');
});

test('dato desactualizado: gris', () => {
  const datos = datosBase();
  datos.indicadores.move = ok({ valor: 100, fecha: '2026-12-01' });
  assert.equal(luz(evaluar(datos), 'move').color, 'gris');
});

test('luces manuales sin revisión: gris', () => {
  const luces = evaluar(datosBase());
  assert.equal(luz(luces, 'factset').color, 'gris');
  assert.equal(luz(luces, 'ism').color, 'gris');
});

test('régimen Fed subiendo: un FactSet fuerte pasa de verde a ámbar y conserva el color bruto', () => {
  const manual = { factset: { crecimiento: 8, fecha: '2026-12-11' } };
  const sube = luz(evaluar(datosBase(), manual), 'factset');
  assert.equal(sube.color, 'ambar');
  assert.equal(sube.colorBruto, 'verde');
  assert.equal(sube.ajustado, true);

  const neutral = luz(evaluar(datosBase(), manual, { regimenFed: { regimen: 'neutral', ajustar: true } }), 'factset');
  assert.equal(neutral.color, 'verde');
  assert.equal(neutral.ajustado, false);
});

test('ISM débil no se ajusta (solo se ajustan los verdes) y valor manual caducado es gris', () => {
  const manual = { ism: { manufacturas: 48, servicios: 49, fecha: '2026-12-11' } };
  assert.equal(luz(evaluar(datosBase(), manual), 'ism').color, 'ambar');
  const caducado = { ism: { manufacturas: 55, servicios: 55, fecha: '2026-11-20' } };
  assert.equal(luz(evaluar(datosBase(), caducado), 'ism').color, 'gris');
});

test('color fijado a mano manda sobre el cálculo y sobre el ajuste de régimen', () => {
  const manual = { ism: { manufacturas: 55, servicios: 55, fecha: '2026-12-11', colorForzado: 'verde' } };
  const l = luz(evaluar(datosBase(), manual), 'ism');
  assert.equal(l.color, 'verde');
  assert.equal(l.ajustado, false);
});

test('empleo: el paro solo da color; con consenso vigente se suma el NFP (el peor manda)', () => {
  assert.equal(luz(evaluar(datosBase()), 'empleo').colorBruto, 'verde');
  const manual = { empleo: { nfpConsenso: 200, fecha: '2026-12-11' } }; // NFP real +165 < 200 → ámbar
  assert.equal(luz(evaluar(datosBase(), manual), 'empleo').colorBruto, 'ambar');
});

test('OCDE: si falla la descarga se usa la variación manual', () => {
  const datos = datosBase();
  datos.indicadores.ocde = { estado: 'error', error: 'sin respuesta' };
  assert.equal(luz(evaluar(datos), 'ocde').color, 'gris');
  const manual = { ocde: { variacion: -0.3, fecha: '2026-12-10' } };
  assert.equal(luz(evaluar(datos, manual), 'ocde').color, 'rojo');
});

test('parámetros del usuario recalculan el color (MOVE rojo desde 90)', () => {
  const p = parametros();
  p.move.rojoDesde = 90;
  const luces = evaluarLuces({ datos: datosBase(), manual: {}, parametros: p, hoy: HOY });
  assert.equal(luz(luces, 'move').color, 'rojo');
});

test('sin ningún dato todas las luces son grises y no se rompe', () => {
  const luces = evaluar(null);
  assert.ok(luces.every((l) => l.color === 'gris'));
});

// --- ISM y NFP automáticos (TradingEconomics) ---

const conTe = (extra) => {
  const d = datosBase();
  Object.assign(d.indicadores, extra);
  return d;
};
const ismAuto = (m, sv, extra = {}) =>
  ok({ fecha: '2026-12-03', manufacturas: m === null ? null : { valor: m }, servicios: sv === null ? null : { valor: sv }, aviso: null, ...extra });

test('ISM automático: color según el peor de los dos, con fecha de publicación', () => {
  const verde = luz(evaluar(conTe({ ism: ismAuto(55.4, 55.8) })), 'ism');
  assert.equal(verde.colorBruto, 'verde');
  assert.equal(verde.fecha, '2026-12-03');
  assert.equal(luz(evaluar(conTe({ ism: ismAuto(55.4, 49) })), 'ism').colorBruto, 'ambar');
});

test('ISM automático: usa la frescura mensual (45 días), no la de los valores manuales (10)', () => {
  assert.equal(luz(evaluar(conTe({ ism: ismAuto(55, 55, { fecha: '2026-11-10' }) })), 'ism').colorBruto, 'verde');
  assert.equal(luz(evaluar(conTe({ ism: ismAuto(55, 55, { fecha: '2026-10-01' }) })), 'ism').color, 'gris');
});

test('ISM automático parcial muestra el aviso; con la descarga caída se usa el valor manual', () => {
  const parcial = luz(evaluar(conTe({ ism: ismAuto(55.4, null, { aviso: 'servicios no disponible' }) })), 'ism');
  assert.match(parcial.texto, /servicios no disponible/);
  const caido = { ism: { estado: 'error', error: 'HTTP 403' } };
  assert.equal(luz(evaluar(conTe(caido)), 'ism').color, 'gris');
  const manual = { ism: { manufacturas: 48, servicios: 49, fecha: '2026-12-11' } };
  assert.equal(luz(evaluar(conTe(caido), manual), 'ism').colorBruto, 'ambar');
});

test('empleo: el consenso automático manda; NFP -6 mil frente a 90 mil es ámbar', () => {
  const auto = { nfpConsenso: ok({ fecha: '2026-12-04', real: -6, consenso: 90 }) };
  const l = luz(evaluar(conTe(auto)), 'empleo');
  assert.equal(l.colorBruto, 'ambar');
  assert.match(l.texto, /NFP -6 mil \(consenso 90 mil\)/);
  const verde = { nfpConsenso: ok({ fecha: '2026-12-04', real: 165, consenso: 65 }) };
  assert.equal(luz(evaluar(conTe(verde)), 'empleo').colorBruto, 'verde');
});

test('empleo: sin consenso automático vigente se usa el manual; sin ninguno solo cuenta el paro', () => {
  const caido = { nfpConsenso: { estado: 'error', error: 'HTTP 403' } };
  const manual = { empleo: { nfpConsenso: 200, fecha: '2026-12-11' } };
  assert.equal(luz(evaluar(conTe(caido), manual), 'empleo').colorBruto, 'ambar');
  const l = luz(evaluar(conTe(caido)), 'empleo');
  assert.equal(l.colorBruto, 'verde');
  assert.match(l.texto, /NFP sin consenso vigente/);
  const viejo = { nfpConsenso: ok({ fecha: '2026-09-04', real: -6, consenso: 90 }) };
  assert.match(luz(evaluar(conTe(viejo)), 'empleo').texto, /NFP sin consenso vigente/);
});
