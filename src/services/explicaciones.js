// Convierte los motivos que devuelven las reglas en frases legibles, usando las plantillas de config/explicaciones.js.
// Lógica pura: no sabe de colores ni de la web.
import { EXPLICACIONES, EXPLICACIONES_GENERALES } from '../../config/explicaciones.js';

// Los números se escriben con coma decimal y como mucho 2 decimales ("3,5", "140", "3,68").
// Los textos (por ejemplo "+15,2") se usan tal cual.
function formatearValor(valor) {
  if (typeof valor === 'number' && Number.isFinite(valor)) return String(Number(valor.toFixed(2))).replace('.', ',');
  if (typeof valor === 'string') return valor;
  return '—';
}

export function rellenar(plantilla, valores = {}) {
  return plantilla.replace(/\{(\w+)\}/g, (_, nombre) => formatearValor(valores[nombre]));
}

// partes: [{ motivo, valores }] que devuelve la regla de la luz.
export function explicarLuz(luzId, partes = []) {
  return partes
    .map(({ motivo, valores }) => EXPLICACIONES[luzId]?.[motivo])
    .map((plantilla, i) => (plantilla ? rellenar(plantilla, partes[i].valores) : null))
    .filter(Boolean)
    .join(' ');
}

export function explicarGeneral(clave, valores) {
  return rellenar(EXPLICACIONES_GENERALES[clave], valores);
}
