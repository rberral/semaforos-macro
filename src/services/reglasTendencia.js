// Tendencia semanal frente a una media simple (luces 4 bancos y 5 amplitud).
import { COLORES } from '../models/luces.js';
import { media } from './medias.js';
import { gris, resultado } from './colores.js';
import { numero, conSigno } from './formato.js';

// Los parámetros opcionales (nivelRojo, semanasEstructura, exigirPendientePositiva) se ignoran si faltan.
export function evaluarTendenciaSemanal(cierres, p) {
  const semanasPendiente = p.exigirPendientePositiva ? (p.semanasPendiente ?? 4) : 0;
  if (cierres.length < p.semanasMedia + semanasPendiente) {
    return gris(`Histórico insuficiente (${cierres.length} semanas)`);
  }

  const ultimo = cierres[cierres.length - 1];
  const mediaActual = media(cierres, p.semanasMedia);
  const distanciaPct = (ultimo / mediaActual - 1) * 100;
  const texto = `Cierre ${numero(ultimo)} · media ${p.semanasMedia} sem. ${numero(mediaActual)} (${conSigno(distanciaPct)} %)`;

  const valores = {
    ultimo: numero(ultimo),
    media: numero(mediaActual),
    semanas: p.semanasMedia,
    distancia: conSigno(distanciaPct),
    margen: p.margenPct,
    nivelRojo: p.nivelRojo,
    semanasEstructura: p.semanasEstructura,
    semanasPendiente: p.semanasPendiente,
  };
  const con = (color, motivo, textoFinal) => resultado(color, textoFinal, [{ motivo, valores }]);

  const bajoNivelRojo = p.nivelRojo != null && ultimo < p.nivelRojo;
  if (bajoNivelRojo) return con(COLORES.ROJO, 'rojo-nivel', `${texto} · por debajo del nivel ${numero(p.nivelRojo, 0)}`);
  if (distanciaPct < -p.margenPct) return con(COLORES.ROJO, 'rojo-bajo-media', texto);

  if (Math.abs(distanciaPct) <= p.margenPct) return con(COLORES.AMBAR, 'ambar-cerca-media', `${texto} · cerca de la media`);
  if (estructuraRota(cierres, p.semanasEstructura)) return con(COLORES.AMBAR, 'ambar-estructura', `${texto} · pierde estructura`);
  if (p.exigirPendientePositiva && pendienteNegativa(cierres, p)) {
    return con(COLORES.AMBAR, 'ambar-pendiente', `${texto} · media con pendiente negativa`);
  }
  return con(COLORES.VERDE, 'verde', texto);
}

// El último cierre está por debajo del mínimo de las N semanas anteriores.
function estructuraRota(cierres, semanas) {
  if (!semanas || cierres.length <= semanas) return false;
  const anteriores = cierres.slice(-1 - semanas, -1);
  return cierres[cierres.length - 1] < Math.min(...anteriores);
}

function pendienteNegativa(cierres, p) {
  const antes = media(cierres.slice(0, cierres.length - p.semanasPendiente), p.semanasMedia);
  return media(cierres, p.semanasMedia) < antes;
}
