// Adaptador de Yahoo Finance (endpoint "chart", no oficial). Si cambia, solo hay que tocar este fichero.
import { pedirTexto } from './http.js';

const aFecha = (segundos, desfase = 0) => new Date((segundos + desfase) * 1000).toISOString().slice(0, 10);

// Devuelve { puntos: [{fecha, cierre}], fechaMercado } con los cierres válidos, de antiguo a reciente.
export function crearYahoo({ urlBase, userAgent, fetchFn, reintentos, esperaMs }) {
  async function cierres(simbolo, { rango, intervalo }) {
    const url = `${urlBase}${encodeURIComponent(simbolo)}?range=${rango}&interval=${intervalo}`;
    const texto = await pedirTexto(url, { fetchFn, cabeceras: { 'User-Agent': userAgent }, reintentos, esperaMs });
    return interpretar(simbolo, texto);
  }
  return { cierres };
}

export function interpretar(simbolo, texto) {
  const json = JSON.parse(texto);
  const error = json?.chart?.error;
  if (error) throw new Error(`Yahoo ${simbolo}: ${error.description ?? error.code}`);

  const resultado = json?.chart?.result?.[0];
  const marcas = resultado?.timestamp;
  const cierres = resultado?.indicators?.quote?.[0]?.close;
  if (!Array.isArray(marcas) || !Array.isArray(cierres)) throw new Error(`Yahoo ${simbolo}: respuesta sin datos`);

  const desfase = resultado.meta?.gmtoffset ?? 0;
  const puntos = [];
  marcas.forEach((marca, i) => {
    if (typeof cierres[i] === 'number' && Number.isFinite(cierres[i])) {
      puntos.push({ fecha: aFecha(marca, desfase), cierre: cierres[i] });
    }
  });
  if (puntos.length === 0) throw new Error(`Yahoo ${simbolo}: sin cierres válidos`);

  // En series semanales la última vela lleva la fecha del lunes: la fecha real del dato es la del último precio.
  const ultimoPrecio = resultado.meta?.regularMarketTime;
  const fechaMercado = ultimoPrecio ? aFecha(ultimoPrecio, desfase) : puntos[puntos.length - 1].fecha;
  return { puntos, fechaMercado };
}
