// Coordina la descarga de todos los indicadores y devuelve los datos en bruto (sin colores).
// Un fallo en un indicador no detiene al resto: queda marcado con estado 'error'.
import { SIMBOLOS, RECOGIDA, FUENTES, EVENTOS_TE } from '../../config/config.js';
import { porcentajeSobreMedia, mapearConLimite } from '../services/amplitud.js';

const ultimo = (lista) => lista[lista.length - 1];

function exigirRango(nombre, valor, minimo, maximo) {
  if (!(valor >= minimo && valor <= maximo)) throw new Error(`${nombre}: valor fuera de rango (${valor})`);
  return valor;
}

export async function recolectar({ yahoo, fred, ocde, componentes, te, registro = console, ahora = () => new Date() }) {
  const indicadores = {};
  const hoy = ahora().toISOString().slice(0, 10);

  async function registrar(nombre, tarea) {
    try {
      const datos = await tarea();
      const claves = Array.isArray(nombre) ? nombre : [nombre];
      for (const clave of claves) indicadores[clave] = { estado: 'ok', ...datos[clave] };
      registro.info(`${claves.join('+')}: ok`);
    } catch (error) {
      const mensaje = String(error.message ?? error).slice(0, 200);
      for (const clave of Array.isArray(nombre) ? nombre : [nombre]) {
        indicadores[clave] = { estado: 'error', error: mensaje };
      }
      registro.error(`${nombre}: ${mensaje}`);
    }
  }

  await Promise.all([
    registrar('credito', async () => {
      const serie = await fred.serie(SIMBOLOS.credito);
      const punto = ultimo(serie);
      return { credito: { valor: exigirRango('Crédito', punto.valor, 0, 30), fecha: punto.fecha } };
    }),
    registrar('move', async () => {
      const { puntos, fechaMercado } = await yahoo.cierres(SIMBOLOS.move, { rango: '1mo', intervalo: '1d' });
      return { move: { valor: exigirRango('MOVE', ultimo(puntos).cierre, 0, 500), fecha: fechaMercado } };
    }),
    registrar('bono10', () => descargarBono10(yahoo, fred, registro)),
    registrar('bancos', async () => ({ bancos: await semanal(yahoo, SIMBOLOS.bancos) })),
    registrar('amplitud', async () => ({ amplitud: await semanal(yahoo, SIMBOLOS.amplitud) })),
    registrar(['s5fi', 's5th'], () => descargarAmplitud(yahoo, componentes, registro)),
    registrar('sectores', async () => ({ sectores: await descargarSectores(yahoo) })),
    registrar('ocde', async () => {
      const serie = (await descargarOcde(ocde, fred, registro)).slice(-RECOGIDA.mesesHistorico);
      return { ocde: { serie, fecha: ultimo(serie).fecha } };
    }),
    registrar('empleo', async () => ({ empleo: await descargarEmpleo(fred) })),
    registrar('ism', async () => ({ ism: await descargarIsm(te, hoy, registro) })),
    registrar('nfpConsenso', async () => ({ nfpConsenso: await descargarNfpConsenso(te, hoy) })),
  ]);

  return { generadoEn: ahora().toISOString(), indicadores };
}

// La OCDE es la fuente principal; si falla se usa la misma serie (CLI del G7) republicada en FRED.
async function descargarOcde(ocde, fred, registro) {
  try {
    return await ocde.serie();
  } catch (error) {
    registro.warn(`ocde: la API de la OCDE falló (${error.message}); se usa FRED`);
    return fred.serie(SIMBOLOS.ocdeRespaldo);
  }
}

async function descargarBono10(yahoo, fred, registro) {
  try {
    const { puntos, fechaMercado } = await yahoo.cierres(SIMBOLOS.bono10, { rango: '1mo', intervalo: '1d' });
    return { bono10: { valor: exigirRango('Bono 10 años', ultimo(puntos).cierre, 0, 25), fecha: fechaMercado } };
  } catch (error) {
    registro.warn(`bono10: Yahoo falló (${error.message}); se usa FRED`);
    const punto = ultimo(await fred.serie(SIMBOLOS.bono10Respaldo));
    return { bono10: { valor: exigirRango('Bono 10 años', punto.valor, 0, 25), fecha: punto.fecha } };
  }
}

async function semanal(yahoo, simbolo) {
  const { puntos, fechaMercado } = await yahoo.cierres(simbolo, { rango: '5y', intervalo: '1wk' });
  return { semanal: puntos.slice(-RECOGIDA.semanasHistorico), fecha: fechaMercado };
}

async function descargarAmplitud(yahoo, componentes, registro) {
  const simbolos = await componentes.simbolos();
  const resultados = await mapearConLimite(simbolos, RECOGIDA.concurrencia, (simbolo) =>
    yahoo.cierres(simbolo, { rango: '1y', intervalo: '1d' }),
  );

  const cierres = {};
  let fecha = '';
  resultados.forEach((r, i) => {
    if (!r.ok) return;
    cierres[simbolos[i]] = r.valor.puntos.map((p) => p.cierre);
    if (r.valor.fechaMercado > fecha) fecha = r.valor.fechaMercado;
  });

  const obtenidos = Object.keys(cierres).length;
  registro.info(`componentes: ${obtenidos}/${simbolos.length} descargados`);
  if (obtenidos < simbolos.length * RECOGIDA.minimoComponentesValidos) {
    throw new Error(`Amplitud: solo ${obtenidos} de ${simbolos.length} componentes descargados`);
  }

  const en50 = porcentajeSobreMedia(cierres, 50);
  const en200 = porcentajeSobreMedia(cierres, 200);
  return {
    s5fi: { valor: en50.valor, validos: en50.validos, fecha },
    s5th: { valor: en200.valor, validos: en200.validos, fecha },
  };
}

// Alinea los ETF sectoriales en las fechas comunes a todos.
async function descargarSectores(yahoo) {
  const descargas = await Promise.all(
    SIMBOLOS.sectores.map((s) => yahoo.cierres(s, { rango: '2y', intervalo: '1d' })),
  );
  const porFecha = descargas.map((d) => new Map(d.puntos.map((p) => [p.fecha, p.cierre])));
  const fechas = descargas[0].puntos
    .map((p) => p.fecha)
    .filter((f) => porFecha.every((mapa) => mapa.has(f)))
    .slice(-RECOGIDA.sesionesHistoricoSectores);
  if (fechas.length < 30) throw new Error('Sectores: pocas fechas comunes entre los ETF');

  const series = {};
  SIMBOLOS.sectores.forEach((simbolo, i) => {
    series[simbolo] = fechas.map((f) => porFecha[i].get(f));
  });
  return { fechas, series, fecha: ultimo(fechas) };
}

async function descargarEmpleo(fred) {
  const [paro, nfp, subsidios] = await Promise.all([
    fred.serie(SIMBOLOS.paro),
    fred.serie(SIMBOLOS.nfp),
    fred.serie(SIMBOLOS.subsidios),
  ]);
  const recorte = (serie) => serie.slice(-RECOGIDA.mesesHistorico);
  // La fecha del bloque es la del dato mensual más antiguo de los dos: si uno se retrasa, se nota.
  const fecha = [ultimo(paro).fecha, ultimo(nfp).fecha].sort()[0];
  return { paro: recorte(paro), nfp: recorte(nfp), subsidios: ultimo(subsidios), fecha };
}

// Última publicación ya ocurrida (fecha anterior a hoy) con dato real. Las filas futuras no tienen "Actual".
async function ultimaPublicacion(te, url, evento, hoy) {
  const filas = await te.lecturas(url, evento);
  const publicada = filas.filter((f) => f.fecha < hoy && f.actual !== null).pop();
  if (!publicada) throw new Error('TradingEconomics: sin publicación con dato real');
  return publicada;
}

// Manufacturas y servicios se piden por separado: si uno falla se usa el otro y se avisa en la luz.
async function descargarIsm(te, hoy, registro) {
  const fuentes = [
    ['manufacturas', FUENTES.tradingEconomics.ismManufacturas, EVENTOS_TE.ismManufacturas],
    ['servicios', FUENTES.tradingEconomics.ismServicios, EVENTOS_TE.ismServicios],
  ];
  const resultados = await Promise.allSettled(fuentes.map(([, url, evento]) => ultimaPublicacion(te, url, evento, hoy)));

  const ism = { manufacturas: null, servicios: null };
  const avisos = [];
  resultados.forEach((r, i) => {
    const nombre = fuentes[i][0];
    if (r.status === 'fulfilled') {
      ism[nombre] = { valor: exigirRango(`ISM ${nombre}`, r.value.actual, 20, 80), referencia: r.value.referencia, fecha: r.value.fecha };
      return;
    }
    registro.warn(`ism ${nombre}: ${r.reason.message}`);
    avisos.push(`${nombre} no disponible`);
  });

  const fechas = [ism.manufacturas?.fecha, ism.servicios?.fecha].filter(Boolean).sort();
  if (fechas.length === 0) throw new Error(resultados[0].reason.message);
  return { ...ism, fecha: fechas[0], aviso: avisos.join(', ') || null };
}

// Se guarda el real de la misma fuente que el consenso para compararlos en la misma base (primera lectura).
async function descargarNfpConsenso(te, hoy) {
  const fila = await ultimaPublicacion(te, FUENTES.tradingEconomics.nfp, EVENTOS_TE.nfp, hoy);
  if (fila.consenso === null) throw new Error('TradingEconomics: la última publicación del NFP no trae consenso');
  return {
    real: exigirRango('NFP', fila.actual, -2000, 2000),
    consenso: exigirRango('Consenso NFP', fila.consenso, -2000, 2000),
    referencia: fila.referencia,
    fecha: fila.fecha,
  };
}
