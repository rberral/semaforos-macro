// Adaptador de FRED (CSV público, sin clave).
import { pedirTexto } from './http.js';
import { leerCsv } from './csv.js';

export function crearFred({ urlBase, fetchFn, reintentos, esperaMs }) {
  // Devuelve [{fecha, valor}] de antiguo a reciente, sin los valores vacíos.
  async function serie(id) {
    const texto = await pedirTexto(`${urlBase}${encodeURIComponent(id)}`, { fetchFn, reintentos, esperaMs });
    return interpretar(id, texto);
  }
  return { serie };
}

export function interpretar(id, texto) {
  const filas = leerCsv(texto);
  if (filas.length < 2 || filas[0].length < 2) throw new Error(`FRED ${id}: respuesta no válida`);

  const puntos = filas
    .slice(1)
    .map(([fecha, valor]) => ({ fecha, valor: Number.parseFloat(valor) }))
    .filter((p) => /^\d{4}-\d{2}-\d{2}$/.test(p.fecha) && Number.isFinite(p.valor));
  if (puntos.length === 0) throw new Error(`FRED ${id}: sin observaciones`);
  return puntos;
}
