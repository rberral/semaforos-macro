// Punto de entrada del Action: descarga los datos y escribe data/data.json.
// Código de salida 1 si no se ha podido descargar ningún indicador (para no publicar una web vacía).
import { mkdir, writeFile } from 'node:fs/promises';
import { FUENTES, RECOGIDA } from '../config/config.js';
import { crearYahoo } from '../src/adapters/yahoo.js';
import { crearFred } from '../src/adapters/fred.js';
import { crearOcde } from '../src/adapters/ocde.js';
import { crearTradingEconomics } from '../src/adapters/tradingeconomics.js';
import { crearComponentes } from '../src/adapters/componentes.js';
import { recolectar } from '../src/controllers/recolector.js';

const opciones = { reintentos: RECOGIDA.reintentos, esperaMs: RECOGIDA.esperaReintentoMs };

const datos = await recolectar({
  yahoo: crearYahoo({ urlBase: FUENTES.yahooChart, userAgent: FUENTES.userAgent, ...opciones }),
  fred: crearFred({ urlBase: FUENTES.fredCsv, ...opciones }),
  ocde: crearOcde({ url: FUENTES.ocde, ...opciones }),
  te: crearTradingEconomics({ userAgent: FUENTES.userAgent, ...opciones }),
  componentes: crearComponentes({ url: FUENTES.wikipediaComponentes, userAgent: FUENTES.userAgent, ...opciones }),
  registro: console,
});

await mkdir('data', { recursive: true });
await writeFile('data/data.json', JSON.stringify(datos), 'utf-8');

const correctos = Object.values(datos.indicadores).filter((i) => i.estado === 'ok').length;
console.info(`Indicadores correctos: ${correctos} de ${Object.keys(datos.indicadores).length}`);
if (correctos === 0) {
  console.error('No se pudo descargar ningún indicador');
  process.exit(1);
}
