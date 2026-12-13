import { test } from 'node:test';
import assert from 'node:assert/strict';
import { interpretar as interpretarYahoo } from '../src/adapters/yahoo.js';
import { interpretar as interpretarFred } from '../src/adapters/fred.js';
import { interpretar as interpretarOcde } from '../src/adapters/ocde.js';
import { extraerSimbolos } from '../src/adapters/componentes.js';
import { pedirTexto } from '../src/adapters/http.js';
import { leerCsv } from '../src/adapters/csv.js';
import { porcentajeSobreMedia, mapearConLimite } from '../src/services/amplitud.js';
import { recolectar } from '../src/controllers/recolector.js';
import { interpretar as interpretarTe, aNumero } from '../src/adapters/tradingeconomics.js';
import { SIMBOLOS, FUENTES, EVENTOS_TE } from '../config/config.js';

const silencio = { info() {}, warn() {}, error() {} };

// --- Adaptadores con respuestas simuladas ---

test('Yahoo: interpreta cierres, ignora nulos y usa la fecha del último precio', () => {
  const texto = JSON.stringify({
    chart: {
      result: [
        {
          meta: { gmtoffset: 0, regularMarketTime: Date.parse('2026-12-11T21:00:00Z') / 1000 },
          timestamp: [Date.parse('2026-12-07T14:30:00Z') / 1000, Date.parse('2026-12-08T14:30:00Z') / 1000],
          indicators: { quote: [{ close: [10, null] }] },
        },
      ],
      error: null,
    },
  });
  const { puntos, fechaMercado } = interpretarYahoo('X', texto);
  assert.deepEqual(puntos, [{ fecha: '2026-12-07', cierre: 10 }]);
  assert.equal(fechaMercado, '2026-12-11');
});

test('Yahoo: error de la API y respuesta vacía lanzan error', () => {
  assert.throws(() => interpretarYahoo('X', JSON.stringify({ chart: { error: { description: 'No data' } } })), /No data/);
  assert.throws(() => interpretarYahoo('X', JSON.stringify({ chart: { result: [{}] } })), /sin datos/);
});

test('FRED: interpreta el CSV y descarta valores vacíos', () => {
  const csv = 'observation_date,UNRATE\n2026-08-01,4.3\n2026-09-01,.\n2026-10-01,4.1\n';
  assert.deepEqual(interpretarFred('UNRATE', csv), [
    { fecha: '2026-08-01', valor: 4.3 },
    { fecha: '2026-10-01', valor: 4.1 },
  ]);
  assert.throws(() => interpretarFred('X', '<html>no es csv</html>'), /no válida/);
});

test('OCDE: interpreta TIME_PERIOD y OBS_VALUE y ordena por fecha', () => {
  const csv = 'REF_AREA,TIME_PERIOD,OBS_VALUE\n"G7","2026-09","99.8"\n"G7","2026-08","99.6"\n';
  assert.deepEqual(interpretarOcde(csv), [
    { fecha: '2026-08-01', valor: 99.6 },
    { fecha: '2026-09-01', valor: 99.8 },
  ]);
  assert.throws(() => interpretarOcde('A,B\n1,2'), /columnas/);
});

test('Componentes: extrae símbolos de la tabla, convierte BRK.B y exige un mínimo', () => {
  const filas = Array.from({ length: 450 }, (_, i) => {
    const simbolo = i === 0 ? 'BRK.B' : `S${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(65 + Math.floor(i / 26) % 26)}`;
    return `<tr><td><a href="#">${simbolo}</a>\n</td><td>Empresa</td></tr>`;
  }).join('');
  const html = `<table class="wikitable" id="constituents"><tbody><tr><th>Symbol</th></tr>${filas}</tbody></table>`;
  const simbolos = extraerSimbolos(html);
  assert.ok(simbolos.includes('BRK-B'));
  assert.ok(simbolos.length >= 400);
  assert.throws(() => extraerSimbolos('<table id="constituents"><tr><th>x</th></tr></table>'), /solo 0/);
  assert.throws(() => extraerSimbolos('<p>nada</p>'), /no se encuentra/);
});

test('CSV: comillas, comas y saltos de línea', () => {
  assert.deepEqual(leerCsv('a,"b,c",d\r\n1,"x ""y""",3\n'), [
    ['a', 'b,c', 'd'],
    ['1', 'x "y"', '3'],
  ]);
});

test('HTTP: reintenta en 429/5xx, no reintenta en 404', async () => {
  let llamadas = 0;
  const flojo = async () => {
    llamadas++;
    return llamadas < 3 ? { ok: false, status: 503 } : { ok: true, text: async () => 'hola' };
  };
  assert.equal(await pedirTexto('http://x', { fetchFn: flojo, reintentos: 2, esperaMs: 0 }), 'hola');
  assert.equal(llamadas, 3);

  let intentos404 = 0;
  const noExiste = async () => {
    intentos404++;
    return { ok: false, status: 404 };
  };
  await assert.rejects(pedirTexto('http://x', { fetchFn: noExiste, reintentos: 2, esperaMs: 0 }), /HTTP 404/);
  assert.equal(intentos404, 1);
});

// --- Amplitud ---

test('porcentaje sobre la media: ignora los valores con histórico corto', () => {
  const sube = Array.from({ length: 60 }, (_, i) => i + 1); // último sobre su media
  const baja = Array.from({ length: 60 }, (_, i) => 60 - i); // último bajo su media
  const corto = [1, 2, 3];
  const r = porcentajeSobreMedia({ A: sube, B: baja, C: corto }, 50);
  assert.equal(r.validos, 2);
  assert.equal(r.valor, 50);
});

test('mapearConLimite: respeta el límite y recoge errores sin detenerse', async () => {
  let activos = 0;
  let maximo = 0;
  const r = await mapearConLimite([1, 2, 3, 4, 5, 6], 2, async (n) => {
    activos++;
    maximo = Math.max(maximo, activos);
    await new Promise((resolve) => setTimeout(resolve, 5));
    activos--;
    if (n === 3) throw new Error('fallo');
    return n * 2;
  });
  assert.ok(maximo <= 2);
  assert.equal(r[2].ok, false);
  assert.deepEqual(r.filter((x) => x.ok).map((x) => x.valor), [2, 4, 8, 10, 12]);
});

// --- Recolector con adaptadores simulados ---

function crearSimulados({ fallos = [], fallosTe = [] } = {}) {
  const dia = (n) => `2026-11-${String(n).padStart(2, '0')}`;
  const fecha = '2026-12-11';
  const puntos = (n, base = 100) => Array.from({ length: n }, (_, i) => ({ fecha: i === n - 1 ? fecha : dia((i % 28) + 1), cierre: base + i }));
  return {
    yahoo: {
      async cierres(simbolo, { intervalo }) {
        if (fallos.includes(simbolo)) throw new Error(`fallo ${simbolo}`);
        if (SIMBOLOS.sectores.includes(simbolo)) {
          const p = Array.from({ length: 300 }, (_, i) => ({ fecha: `d${i}`, cierre: 100 + i }));
          return { puntos: p, fechaMercado: fecha };
        }
        const n = simbolo === '^MOVE' || simbolo === '^TNX' ? 20 : intervalo === '1wk' ? 200 : 250;
        return { puntos: puntos(n, simbolo === '^TNX' ? 4.2 : 100), fechaMercado: fecha };
      },
    },
    fred: {
      async serie(id) {
        if (fallos.includes(id)) throw new Error(`fallo ${id}`);
        const base = id === 'PAYEMS' ? 158000 : 4;
        return Array.from({ length: 30 }, (_, i) => ({ fecha: `2026-${String((i % 12) + 1).padStart(2, '0')}-01`, valor: base + i / 10 }));
      },
    },
    ocde: { serie: async () => Array.from({ length: 30 }, (_, i) => ({ fecha: `2026-10-01`, valor: 99 + i / 10 })) },
    componentes: { simbolos: async () => Array.from({ length: 10 }, (_, i) => `T${i}`) },
    te: {
      async lecturas(url) {
        if (fallosTe.includes(url)) throw new Error('HTTP 403');
        if (url === FUENTES.tradingEconomics.nfp) {
          return [
            { fecha: '2026-11-06', referencia: 'Oct', actual: 165, anterior: 60, consenso: 65 },
            { fecha: '2026-12-04', referencia: 'Nov', actual: -6, anterior: 144, consenso: 90 },
            { fecha: '2027-01-08', referencia: 'Dec', actual: null, anterior: -6, consenso: null },
          ];
        }
        const servicios = url === FUENTES.tradingEconomics.ismServicios;
        return [
          { fecha: '2026-11-03', referencia: 'Oct', actual: servicios ? 54.5 : 55.5, anterior: 54, consenso: 54 },
          { fecha: '2026-12-03', referencia: 'Nov', actual: servicios ? 55.8 : 55.4, anterior: 54.5, consenso: 55 },
          { fecha: '2027-01-05', referencia: 'Dec', actual: null, anterior: 55, consenso: null },
        ];
      },
    },
  };
}

test('recolector: genera todos los indicadores con estado ok', async () => {
  const datos = await recolectar({ ...crearSimulados(), registro: silencio, ahora: () => new Date('2026-12-12T00:00:00Z') });
  assert.equal(datos.generadoEn, '2026-12-12T00:00:00.000Z');
  const ind = datos.indicadores;
  for (const clave of ['credito', 'move', 'bono10', 'bancos', 'amplitud', 's5fi', 's5th', 'sectores', 'ocde', 'empleo', 'ism', 'nfpConsenso']) {
    assert.equal(ind[clave].estado, 'ok', clave);
  }
  assert.equal(ind.bancos.semanal.length, 156);
  assert.equal(ind.bancos.fecha, '2026-12-11');
  assert.equal(ind.sectores.series.XLY.length, ind.sectores.fechas.length);
  assert.ok(ind.s5fi.valor >= 0 && ind.s5th.validos === 10);
});

test('recolector: un fallo en un indicador no detiene al resto', async () => {
  const datos = await recolectar({ ...crearSimulados({ fallos: ['^MOVE', 'UNRATE'] }), registro: silencio });
  assert.equal(datos.indicadores.move.estado, 'error');
  assert.match(datos.indicadores.move.error, /fallo \^MOVE/);
  assert.equal(datos.indicadores.empleo.estado, 'error');
  assert.equal(datos.indicadores.credito.estado, 'ok');
});

test('recolector: bono a 10 años cae a FRED si falla Yahoo', async () => {
  const datos = await recolectar({ ...crearSimulados({ fallos: ['^TNX'] }), registro: silencio });
  assert.equal(datos.indicadores.bono10.estado, 'ok');
});

test('recolector: valores fuera de rango se rechazan (p. ej. escala x10 del bono)', async () => {
  const sim = crearSimulados();
  sim.yahoo.cierres = async () => ({ puntos: [{ fecha: '2026-12-11', cierre: 42.5 }], fechaMercado: '2026-12-11' });
  const datos = await recolectar({ ...sim, registro: silencio });
  assert.equal(datos.indicadores.bono10.estado, 'ok'); // Yahoo fuera de rango → respaldo FRED
  assert.equal(datos.indicadores.move.estado, 'ok');
});

test('recolector: amplitud falla si se descargan pocos componentes', async () => {
  const sim = crearSimulados();
  const original = sim.yahoo.cierres;
  sim.yahoo.cierres = async (simbolo, opciones) => {
    if (/^T\d$/.test(simbolo) && simbolo !== 'T0') throw new Error('sin datos');
    return original(simbolo, opciones);
  };
  const datos = await recolectar({ ...sim, registro: silencio });
  assert.equal(datos.indicadores.s5fi.estado, 'error');
  assert.equal(datos.indicadores.s5th.estado, 'error');
});

test('recolector: la OCDE cae a FRED si falla su API', async () => {
  const simulados = crearSimulados();
  simulados.ocde = { serie: async () => { throw new Error('HTTP 500'); } };
  const datos = await recolectar({ ...simulados, registro: silencio });
  assert.equal(datos.indicadores.ocde.estado, 'ok');
  assert.ok(datos.indicadores.ocde.serie.length > 0);
});

test('recolector: si fallan la OCDE y FRED, la luz queda en error sin parar el resto', async () => {
  const simulados = crearSimulados({ fallos: [SIMBOLOS.ocdeRespaldo] });
  simulados.ocde = { serie: async () => { throw new Error('HTTP 500'); } };
  const datos = await recolectar({ ...simulados, registro: silencio });
  assert.equal(datos.indicadores.ocde.estado, 'error');
  assert.equal(datos.indicadores.move.estado, 'ok');
});

// --- TradingEconomics ---

const fila = (...c) => `<tr>${c.map((x) => `<td><span>${x}</span></td>`).join('')}</tr>`;
const HTML_NFP = `<table>
  <tr><th>Calendar</th><th>GMT</th><th>Reference</th></tr>
  ${fila('2026-11-06', '01:30 PM', '<a href="/x">Non Farm Payrolls</a>', 'Oct', '165K', '60K', '', '40.0K')}
  ${fila('2026-12-04', '01:30 PM', '<a href="/x">Non Farm Payrolls</a>', 'Nov', '-6K', '144K', '90K', '82.0K')}
  ${fila('2027-01-08', '01:30 PM', '<a href="/x">Non Farm Payrolls</a>', 'Dec', '', '-6K', '', '')}
  ${fila('2026-12-04', '01:30 PM', '<a href="/y">Nonfarm Payrolls Private</a>', 'Nov', '1K', '2K', '3K', '')}
</table>`;

test('TradingEconomics: lee actual, anterior y consenso, conserva celdas vacías y filtra por evento', () => {
  const filas = interpretarTe(HTML_NFP, EVENTOS_TE.nfp);
  assert.equal(filas.length, 3);
  assert.deepEqual(filas[1], { fecha: '2026-12-04', referencia: 'Nov', actual: -6, anterior: 144, consenso: 90 });
  assert.equal(filas[0].consenso, null); // sin consenso: no se confunde con el TEForecast (40.0K)
  assert.equal(filas[2].actual, null);
});

test('TradingEconomics: sin tabla reconocible lanza error claro; conversión de unidades', () => {
  assert.throws(() => interpretarTe('<html>captcha</html>', EVENTOS_TE.nfp), /no se encontró la tabla/);
  assert.equal(aNumero('165K'), 165);
  assert.equal(aNumero('1.2M'), 1200);
  assert.equal(aNumero('55.4'), 55.4);
  assert.equal(aNumero('1,234'), 1234);
  assert.equal(aNumero(''), null);
  assert.equal(aNumero('n/a'), null);
});

test('recolector: ISM y consenso NFP usan la última publicación pasada, no la futura', async () => {
  const datos = await recolectar({ ...crearSimulados(), registro: silencio, ahora: () => new Date('2026-12-13T10:00:00Z') });
  assert.equal(datos.indicadores.ism.manufacturas.valor, 55.4);
  assert.equal(datos.indicadores.ism.servicios.valor, 55.8);
  assert.equal(datos.indicadores.ism.fecha, '2026-12-03');
  assert.equal(datos.indicadores.ism.aviso, null);
  assert.deepEqual(
    [datos.indicadores.nfpConsenso.real, datos.indicadores.nfpConsenso.consenso, datos.indicadores.nfpConsenso.fecha],
    [-6, 90, '2026-12-04'],
  );
});

test('recolector: el día de la publicación aún no se usa esa fila (puede no tener el dato)', async () => {
  const datos = await recolectar({ ...crearSimulados(), registro: silencio, ahora: () => new Date('2026-12-04T09:00:00Z') });
  assert.equal(datos.indicadores.nfpConsenso.real, 165); // sigue la publicación anterior
});

test('recolector: si falla el ISM de servicios se usa manufacturas y se avisa', async () => {
  const sim = crearSimulados({ fallosTe: [FUENTES.tradingEconomics.ismServicios] });
  const datos = await recolectar({ ...sim, registro: silencio });
  assert.equal(datos.indicadores.ism.estado, 'ok');
  assert.equal(datos.indicadores.ism.servicios, null);
  assert.match(datos.indicadores.ism.aviso, /servicios no disponible/);
});

test('recolector: si falla TradingEconomics entero, ISM y NFP quedan en error sin parar el resto', async () => {
  const t = FUENTES.tradingEconomics;
  const sim = crearSimulados({ fallosTe: [t.ismManufacturas, t.ismServicios, t.nfp] });
  const datos = await recolectar({ ...sim, registro: silencio });
  assert.equal(datos.indicadores.ism.estado, 'error');
  assert.equal(datos.indicadores.nfpConsenso.estado, 'error');
  assert.equal(datos.indicadores.move.estado, 'ok');
});

test('TradingEconomics: sin tabla, lee la frase descriptiva y se queda con el mes más reciente', () => {
  const html = `<div><h1>US Services Growth</h1>
    <p>The ISM Services PMI rose to 55.8 in November 2026 from 54.5 in October and beating forecasts of 54.5.</p>
    <ul><li>The ISM Services PMI fell to 54.9 in September 2026 from 55.4 in August.</li>
    <li>The ISM Services PMI steadied at 53.8 in January 2026, the same as December.</li></ul></div>`;
  assert.deepEqual(interpretarTe(html, EVENTOS_TE.ismServicios), [
    { fecha: '2026-12-01', referencia: 'Nov', actual: 55.8, anterior: null, consenso: null },
  ]);
  // el año cambia de forma correcta
  const diciembre = '<p>The ISM Services PMI rose to 54.4 in December 2025 from 52.6 in November.</p>';
  assert.equal(interpretarTe(diciembre, EVENTOS_TE.ismServicios)[0].fecha, '2026-01-01');
  // una página sin tabla ni frase sigue dando error claro (p. ej. el NFP, cuya frase no trae esa forma)
  assert.throws(() => interpretarTe('<p>Non Farm Payrolls decreased by 6 thousand in November.</p>', EVENTOS_TE.nfp), /ni la frase/);
});

test('OCDE: si la respuesta mezcla varias series se rechaza', () => {
  const csv = 'TIME_PERIOD,OBS_VALUE\n"2026-09","99.8"\n"2026-09","100.1"\n';
  assert.throws(() => interpretarOcde(csv), /mezcla varias series/);
});
