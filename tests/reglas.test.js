import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluarTendenciaSemanal } from '../src/services/reglasTendencia.js';
import { evaluarSectores, evaluarLideres, evaluarRatio } from '../src/services/reglasSectores.js';
import { evaluarOcde, evaluarParo, evaluarNfp, nfpDesdeNivel, evaluarFactset, evaluarIsm } from '../src/services/reglasEconomia.js';
import { resumirCiclo } from '../src/services/ciclo.js';
import { estaObsoleto } from '../src/services/frescura.js';
import { media } from '../src/services/medias.js';
import { parametros, rampa, mensual } from './ayudas.js';

const p = parametros();

// --- Bancos / amplitud ---

test('media simple de los últimos n valores', () => {
  assert.equal(media([1, 2, 3, 4], 2), 3.5);
  assert.equal(media([1, 2], 3), null);
});

test('bancos: tendencia alcista clara es verde', () => {
  const cierres = rampa(100, 200, 60);
  assert.equal(evaluarTendenciaSemanal(cierres, p.bancos).color, 'verde');
});

test('bancos: cerca de la media es ámbar', () => {
  const cierres = [...rampa(100, 100, 59), 101];
  assert.equal(evaluarTendenciaSemanal(cierres, { ...p.bancos, nivelRojo: null }).color, 'ambar');
});

test('bancos: por debajo de la media (más allá del margen) es rojo', () => {
  const cierres = [...rampa(200, 200, 59), 150.5];
  assert.equal(evaluarTendenciaSemanal(cierres, { ...p.bancos, nivelRojo: null }).color, 'rojo');
});

test('bancos: pierde el nivel rojo absoluto aunque esté sobre la media', () => {
  const cierres = rampa(100, 140, 60); // sobre su media pero por debajo de 150
  assert.equal(evaluarTendenciaSemanal(cierres, p.bancos).color, 'rojo');
  assert.equal(evaluarTendenciaSemanal(cierres, { ...p.bancos, nivelRojo: null }).color, 'verde');
});

test('bancos: pérdida de estructura es ámbar', () => {
  // Sube, hace máximos y el último cierre rompe el mínimo de las 8 semanas anteriores
  // pero sigue por encima de la media + margen.
  const cierres = [...rampa(100, 300, 55), 290, 280, 285, 288, 270];
  const res = evaluarTendenciaSemanal(cierres, { ...p.bancos, nivelRojo: null });
  assert.equal(res.color, 'ambar');
  assert.match(res.texto, /estructura/);
});

test('bancos: media con pendiente negativa impide el verde', () => {
  // Cae durante años y rebota por encima de la media (que sigue bajando).
  const cierres = [...rampa(300, 200, 59), 260];
  const res = evaluarTendenciaSemanal(cierres, { ...p.bancos, nivelRojo: null, semanasEstructura: 0 });
  assert.equal(res.color, 'ambar');
  assert.match(res.texto, /pendiente negativa/);
  const sinExigir = { ...p.bancos, nivelRojo: null, semanasEstructura: 0, exigirPendientePositiva: false };
  assert.equal(evaluarTendenciaSemanal(cierres, sinExigir).color, 'verde');
});

test('amplitud: parámetros opcionales ausentes no rompen la regla', () => {
  const cierres = rampa(100, 200, 60);
  assert.equal(evaluarTendenciaSemanal(cierres, p.amplitud).color, 'verde');
});

test('tendencia: histórico insuficiente es gris', () => {
  assert.equal(evaluarTendenciaSemanal([1, 2, 3], p.bancos).color, 'gris');
});

// --- Sectores ---

const sectoresDe = (rentabilidades) => {
  const series = {};
  for (const [simbolo, pct] of Object.entries(rentabilidades)) {
    series[simbolo] = [...Array(30).fill(100), 100 * (1 + pct / 100)];
  }
  return series;
};

test('sectores/líderes: 0 defensivos entre los 3 primeros es verde', () => {
  const series = sectoresDe({ XLK: 9, XLY: 8, XLE: 7, XLP: 1, XLU: 0, XLV: -1 });
  assert.equal(evaluarLideres(series, p.sectores).color, 'verde');
});

test('sectores/líderes: 1 defensivo es ámbar y 2 o más es rojo', () => {
  assert.equal(evaluarLideres(sectoresDe({ XLP: 9, XLK: 8, XLE: 7, XLU: 1 }), p.sectores).color, 'ambar');
  assert.equal(evaluarLideres(sectoresDe({ XLP: 9, XLU: 8, XLE: 7, XLK: 1 }), p.sectores).color, 'rojo');
});

test('sectores/ratio: sobre la media y subiendo es verde; bajo la media y cayendo es rojo', () => {
  const sube = { XLY: rampa(100, 150, 60), XLP: Array(60).fill(100) };
  const cae = { XLY: rampa(150, 100, 60), XLP: Array(60).fill(100) };
  assert.equal(evaluarRatio(sube, p.sectores).color, 'verde');
  assert.equal(evaluarRatio(cae, p.sectores).color, 'rojo');
});

test('sectores/modo ambos: toma el peor de los dos', () => {
  const series = sectoresDe({ XLK: 9, XLE: 7, XLF: 5, XLP: 0 });
  series.XLY = rampa(150, 100, 31); // ratio cayendo
  series.XLP = Array(31).fill(100);
  const datos = { series };
  assert.equal(evaluarSectores(datos, { ...p.sectores, modo: 'lideres', diasMediaRatio: 20 }).color, 'verde');
  assert.equal(evaluarSectores(datos, { ...p.sectores, modo: 'ambos', diasMediaRatio: 20 }).color, 'rojo');
});

// --- Economía ---

test('OCDE: ventana de 2 meses con tolerancia 0,1', () => {
  assert.equal(evaluarOcde(mensual([99.5, 99.7, 99.9]), p.ocde).color, 'verde');
  assert.equal(evaluarOcde(mensual([99.5, 99.55, 99.6]), p.ocde).color, 'ambar');
  assert.equal(evaluarOcde(mensual([99.9, 99.7, 99.5]), p.ocde).color, 'rojo');
  assert.equal(evaluarOcde(mensual([99.9, 99.8]), p.ocde).color, 'gris');
});

test('paro: +0,3 en 3 meses es ámbar y +0,5 es rojo (sin errores de coma flotante)', () => {
  assert.equal(evaluarParo(mensual([4.1, 4.1, 4.2, 4.4]), p.paro).color, 'ambar'); // 4,4 - 4,1 = 0,3
  assert.equal(evaluarParo(mensual([4.1, 4.3, 4.5, 4.6]), p.paro).color, 'rojo'); // +0,5
  assert.equal(evaluarParo(mensual([4.2, 4.2, 4.1, 4.1]), p.paro).color, 'verde');
});

test('NFP: igual o por encima del consenso es verde, por debajo ámbar', () => {
  assert.equal(evaluarNfp(100, 100).color, 'verde');
  assert.equal(evaluarNfp(100, 120).color, 'ambar');
  assert.equal(evaluarNfp(-6, 90).color, 'ambar');
  assert.equal(evaluarNfp(null, 90).color, 'gris');
});

test('NFP desde el nivel de empleo: diferencia con el mes anterior', () => {
  assert.equal(nfpDesdeNivel(mensual([158000, 158100])), 100);
  assert.equal(nfpDesdeNivel(mensual([158000])), null);
});

test('FactSet: 5 % verde, 0 % ámbar, negativo rojo', () => {
  assert.equal(evaluarFactset(5, p.factset).color, 'verde');
  assert.equal(evaluarFactset(0, p.factset).color, 'ambar');
  assert.equal(evaluarFactset(-0.1, p.factset).color, 'rojo');
});

test('ISM: 50 verde, por debajo ámbar, el peor de los dos, y sin valores gris', () => {
  assert.equal(evaluarIsm({ manufacturas: 50, servicios: 55 }, p.ism).color, 'verde');
  assert.equal(evaluarIsm({ manufacturas: 52, servicios: 49.9 }, p.ism).color, 'ambar');
  assert.equal(evaluarIsm({ manufacturas: 48 }, p.ism).color, 'ambar');
  assert.equal(evaluarIsm({}, p.ism).color, 'gris');
});

// --- Ciclo y frescura ---

test('ciclo: 0 rojas normal, 1-2 bache, 3 o más cambio; el gris no cuenta', () => {
  const luces = (colores) => colores.map((color) => ({ color }));
  assert.equal(resumirCiclo(luces(['verde', 'ambar', 'gris']), p.ciclo).estado, 'normal');
  assert.equal(resumirCiclo(luces(['rojo', 'verde']), p.ciclo).estado, 'bache');
  assert.equal(resumirCiclo(luces(['rojo', 'rojo', 'gris', 'gris']), p.ciclo).estado, 'bache');
  assert.equal(resumirCiclo(luces(['rojo', 'rojo', 'rojo']), p.ciclo).estado, 'cambio');
});

test('ciclo: puntuación ponderada con rojo 1 y ámbar 0,5', () => {
  const r = resumirCiclo([{ color: 'rojo' }, { color: 'ambar' }, { color: 'ambar' }, { color: 'gris' }], p.ciclo);
  assert.equal(r.puntuacion, 2);
  assert.equal(r.grises, 1);
});

test('frescura: pasado el máximo de días es obsoleto', () => {
  const hoy = new Date('2026-12-13T10:00:00Z');
  assert.equal(estaObsoleto('2026-12-08', hoy, 5), false);
  assert.equal(estaObsoleto('2026-12-07', hoy, 5), true);
  assert.equal(estaObsoleto('no-es-fecha', hoy, 5), true);
});
