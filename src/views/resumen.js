// Resumen del estado del ciclo (parte superior de la página).
import { el } from './dom.js';
import { TEXTOS_ESTADO } from '../services/ciclo.js';
import { numero } from '../services/formato.js';

export function crearResumen(ciclo, generadoEn) {
  return el(
    'section',
    { clase: `resumen estado-${ciclo.estado}`, 'aria-label': 'Estado del ciclo' },
    el('h2', { texto: TEXTOS_ESTADO[ciclo.estado] }),
    el('p', {
      clase: 'cifras',
      texto: `Rojas: ${ciclo.rojas} · Ámbar: ${ciclo.ambar} · Verdes: ${ciclo.verdes} · Sin dato: ${ciclo.grises} · Puntuación ponderada: ${numero(ciclo.puntuacion, 1)}`,
    }),
    el('p', {
      clase: 'meta',
      texto: generadoEn
        ? `Datos descargados el ${generadoEn.slice(0, 10)} a las ${generadoEn.slice(11, 16)} UTC. Lectura orientativa, no es asesoramiento financiero.`
        : 'Sin datos descargados todavía. Lectura orientativa, no es asesoramiento financiero.',
    }),
  );
}
