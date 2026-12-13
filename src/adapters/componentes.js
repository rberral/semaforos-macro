// Lista de componentes del S&P 500 desde Wikipedia (tabla "constituents").
import { pedirTexto } from './http.js';

const PATRON_SIMBOLO = /^[A-Z]{1,5}([.-][A-Z])?$/;
const MINIMO_ESPERADO = 400;

export function crearComponentes({ url, userAgent, fetchFn, reintentos, esperaMs }) {
  async function simbolos() {
    const texto = await pedirTexto(url, { fetchFn, cabeceras: { 'User-Agent': userAgent }, reintentos, esperaMs });
    return extraerSimbolos(JSON.parse(texto)?.parse?.text ?? '');
  }
  return { simbolos };
}

// Devuelve los símbolos en formato Yahoo (BRK.B → BRK-B), sin duplicados.
export function extraerSimbolos(html) {
  const inicio = html.indexOf('id="constituents"');
  if (inicio < 0) throw new Error('Componentes: no se encuentra la tabla');
  const tabla = html.slice(inicio, html.indexOf('</table>', inicio));

  const simbolos = new Set();
  for (const fila of tabla.split('<tr').slice(2)) {
    const celda = fila.match(/<td[^>]*>([\s\S]*?)<\/td>/);
    const simbolo = celda?.[1].replace(/<[^>]*>/g, '').trim();
    if (simbolo && PATRON_SIMBOLO.test(simbolo)) simbolos.add(simbolo.replace('.', '-'));
  }
  if (simbolos.size < MINIMO_ESPERADO) {
    throw new Error(`Componentes: solo ${simbolos.size} símbolos (se esperaban más de ${MINIMO_ESPERADO})`);
  }
  return [...simbolos];
}
