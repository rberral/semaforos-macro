// Adaptador de la OCDE (API SDMX, formato CSV). La URL exacta del indicador está en config.FUENTES.ocde.
import { pedirTexto } from './http.js';
import { leerCsv } from './csv.js';

export function crearOcde({ url, fetchFn, reintentos, esperaMs }) {
  // Devuelve [{fecha: 'AAAA-MM-01', valor}] de antiguo a reciente.
  async function serie() {
    const texto = await pedirTexto(url, { fetchFn, reintentos, esperaMs });
    return interpretar(texto);
  }
  return { serie };
}

export function interpretar(texto) {
  const [cabecera, ...filas] = leerCsv(texto);
  const iPeriodo = cabecera?.indexOf('TIME_PERIOD') ?? -1;
  const iValor = cabecera?.indexOf('OBS_VALUE') ?? -1;
  if (iPeriodo < 0 || iValor < 0) throw new Error('OCDE: el CSV no tiene las columnas esperadas');

  const puntos = filas
    .map((fila) => ({ periodo: fila[iPeriodo], valor: Number.parseFloat(fila[iValor]) }))
    .filter((p) => /^\d{4}-\d{2}$/.test(p.periodo) && Number.isFinite(p.valor))
    .map((p) => ({ fecha: `${p.periodo}-01`, valor: p.valor }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (puntos.length === 0) throw new Error('OCDE: sin observaciones');
  // La clave de la URL deja libres las dos últimas dimensiones: si devolviera varias series, se mezclarían.
  if (new Set(puntos.map((p) => p.fecha)).size !== puntos.length) throw new Error('OCDE: la respuesta mezcla varias series');
  return puntos;
}
