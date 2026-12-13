// Reglas básicas de color, reutilizadas por todas las luces.
import { COLORES } from '../models/luces.js';

const GRAVEDAD = { [COLORES.VERDE]: 0, [COLORES.AMBAR]: 1, [COLORES.ROJO]: 2 };

// partes: [{ motivo, valores }] para explicar el color (ver src/services/explicaciones.js).
export function resultado(color, texto, partes = []) {
  return { color, texto, partes };
}

export function gris(texto) {
  return resultado(COLORES.GRIS, texto);
}

// El peor de varios colores. El gris no cuenta; si todo es gris, devuelve gris.
export function peorColor(colores) {
  const validos = colores.filter((c) => c in GRAVEDAD);
  if (validos.length === 0) return COLORES.GRIS;
  return validos.reduce((peor, c) => (GRAVEDAD[c] > GRAVEDAD[peor] ? c : peor));
}

// Para indicadores donde "más es peor" (MOVE, bonos, diferencial de crédito).
export function colorAscendente(valor, { ambarDesde, rojoDesde }) {
  if (valor >= rojoDesde) return COLORES.ROJO;
  if (valor >= ambarDesde) return COLORES.AMBAR;
  return COLORES.VERDE;
}

// Para indicadores donde "más es mejor" (amplitud, ISM). rojoPorDebajo puede ser null.
export function colorDescendente(valor, { verdeDesde, rojoPorDebajo = null }) {
  if (valor >= verdeDesde) return COLORES.VERDE;
  if (rojoPorDebajo !== null && valor < rojoPorDebajo) return COLORES.ROJO;
  return COLORES.AMBAR;
}

// Con la Fed subiendo tipos, un dato fuerte (verde) se considera ámbar.
export function ajustarPorRegimen(color, { regimen, ajustar }) {
  if (ajustar && regimen === 'subiendo' && color === COLORES.VERDE) {
    return { color: COLORES.AMBAR, ajustado: true };
  }
  return { color, ajustado: false };
}
