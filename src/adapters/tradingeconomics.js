// Adaptador de TradingEconomics: lee la tabla "Calendar" (Actual / Previous / Consensus) de la página de un indicador.
// No hay API gratuita: se interpreta el HTML. Si la página cambia, se lanza un error claro y la luz usa el valor manual.
import { pedirTexto } from './http.js';

const MESES = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

export function crearTradingEconomics({ userAgent, fetchFn, reintentos, esperaMs }) {
  // Devuelve [{fecha, referencia, actual, anterior, consenso}] de antiguo a reciente.
  // Los valores vacíos (aún sin publicar) llegan como null. "evento" filtra por el nombre de la fila.
  async function lecturas(url, evento) {
    const html = await pedirTexto(url, {
      fetchFn,
      reintentos,
      esperaMs,
      cabeceras: { 'User-Agent': userAgent, 'Accept-Language': 'en' },
    });
    return interpretar(html, evento);
  }
  return { lecturas };
}

export function interpretar(html, evento) {
  const filas = [...html.matchAll(/<tr[\s\S]*?<\/tr>/gi)]
    .map((fila) => celdas(fila[0]))
    .map((c) => leerFila(c, evento))
    .filter(Boolean)
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (filas.length > 0) return filas;
  const deTexto = leerFrase(html, evento);
  if (deTexto) return [deTexto];
  throw new Error('TradingEconomics: no se encontró la tabla de calendario ni la frase con el dato');
}

const NOMBRES_MES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Respaldo para páginas sin tabla (p. ej. ISM de servicios): lee la frase descriptiva
// "The ISM Services PMI rose to 55.8 in November 2026 from ...". Se queda con el mes más reciente que aparezca.
// La fecha de publicación no consta: se usa el día 1 del mes siguiente (la cifra sale a los pocos días).
function leerFrase(html, evento) {
  const patron = new RegExp(`(?:${evento.source})[^.]*?\\b(?:to|at)\\s+(?<valor>\\d+(?:\\.\\d+)?)\\s+in\\s+(?<mes>[A-Za-z]+)\\s+(?:of\\s+)?(?<anio>\\d{4})`, 'gi');
  const lecturas = [...textoPlano(html).matchAll(patron)]
    .map(({ groups: g }) => ({ valor: Number(g.valor), mes: NOMBRES_MES.findIndex((n) => n.toLowerCase() === g.mes.toLowerCase()), anio: Number(g.anio) }))
    .filter((l) => l.mes >= 0)
    .sort((a, b) => a.anio * 12 + a.mes - (b.anio * 12 + b.mes));
  const ultima = lecturas.pop();
  if (!ultima) return null;
  const siguiente = ultima.anio * 12 + ultima.mes + 1;
  const fecha = `${Math.floor(siguiente / 12)}-${String((siguiente % 12) + 1).padStart(2, '0')}-01`;
  return { fecha, referencia: NOMBRES_MES[ultima.mes].slice(0, 3), actual: ultima.valor, anterior: null, consenso: null };
}

// Se conservan las celdas vacías para no confundir "sin consenso" con otra columna.
function celdas(htmlFila) {
  return [...htmlFila.matchAll(/<td[\s\S]*?<\/td>/gi)].map((td) => textoPlano(td[0]));
}

function textoPlano(html) {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

// Fila válida: fecha, nombre del evento, mes de referencia y las columnas Actual, Previous y Consensus a continuación.
function leerFila(c, evento) {
  const iMes = c.findIndex((texto) => MESES.test(texto));
  const fecha = c.find((texto) => FECHA.test(texto));
  const nombre = c.find((texto) => evento.test(texto));
  if (iMes < 0 || !fecha || !nombre) return null;
  return {
    fecha,
    referencia: c[iMes],
    actual: aNumero(c[iMes + 1]),
    anterior: aNumero(c[iMes + 2]),
    consenso: aNumero(c[iMes + 3]),
  };
}

// "165K" → 165 (miles), "1.2M" → 1200, "55.4" → 55.4, "" → null.
export function aNumero(texto) {
  const limpio = String(texto ?? '').replace(/,/g, '').trim();
  const partes = limpio.match(/^(-?\d+(?:\.\d+)?)\s*([KMB])?$/i);
  if (!partes) return null;
  const factor = { K: 1, M: 1000, B: 1_000_000 }[partes[2]?.toUpperCase()] ?? 1;
  return Number(partes[1]) * factor;
}
