// Ayudas compartidas por los tests (no es un test).
import { PARAMETROS_POR_DEFECTO } from '../config/config.js';

export const parametros = () => structuredClone(PARAMETROS_POR_DEFECTO);

// Serie semanal [{fecha, cierre}] con los cierres dados.
export function semanal(cierres, fechaFinal = '2026-12-11') {
  return cierres.map((cierre, i) => ({ fecha: i === cierres.length - 1 ? fechaFinal : '2026-01-01', cierre }));
}

// n valores que suben linealmente de a a b.
export function rampa(a, b, n) {
  return Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
}

// Serie mensual [{fecha, valor}] terminando en 2026-10-01.
export function mensual(valores) {
  return valores.map((valor, i) => ({ fecha: i === valores.length - 1 ? '2026-10-01' : '2025-01-01', valor }));
}

export const HOY = new Date('2026-12-13T10:00:00Z');
