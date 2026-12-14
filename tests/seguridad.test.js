import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { PARAMETROS_POR_DEFECTO, ETIQUETAS_PARAMETROS, OPCIONES_PARAMETROS, PARAMETROS_NULABLES, ENLACES, DESCRIPCIONES, GRUPOS_PARAMETROS, GUIAS } from '../config/config.js';
import { LUCES } from '../src/models/luces.js';
import { describirAfectados, partirEnlaces } from '../src/services/formato.js';

function ficheros(carpeta) {
  return readdirSync(carpeta).flatMap((nombre) => {
    const ruta = join(carpeta, nombre);
    return statSync(ruta).isDirectory() ? ficheros(ruta) : [ruta];
  });
}

const codigoWeb = [...ficheros('src/views'), 'src/controllers/panel.js', 'web/main.js', 'index.html'];

test('la web no inserta HTML ni ejecuta texto como código', () => {
  const prohibido = /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|new Function/;
  for (const ruta of codigoWeb) {
    assert.doesNotMatch(readFileSync(ruta, 'utf-8'), prohibido, ruta);
  }
});

test('index.html: sin scripts ni estilos en línea, sin recursos externos y con CSP', () => {
  const html = readFileSync('index.html', 'utf-8');
  assert.match(html, /Content-Security-Policy/);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)/);
  assert.doesNotMatch(html, /\son\w+\s*=/);
  assert.doesNotMatch(html, /<style/);
  assert.doesNotMatch(html, /(src|href)="https?:/);
});

test('los enlaces externos de la configuración son https', () => {
  for (const enlaces of Object.values(ENLACES)) {
    for (const { url } of enlaces) assert.match(url, /^https:\/\//);
  }
});

// El workflow vive en .github/workflows; mientras no se haya movido ahí, se revisa la copia de instalar/.
const RUTAS_WORKFLOW = ['.github/workflows/actualizar-y-desplegar.yml', 'instalar/actualizar-y-desplegar.yml'];

test('el workflow usa solo los permisos mínimos y acciones con versión fijada', () => {
  const ruta = RUTAS_WORKFLOW.find((r) => existsSync(r));
  assert.ok(ruta, 'no se encuentra el workflow');
  const yml = readFileSync(ruta, 'utf-8');
  const permisos = yml.match(/^permissions:\n((?: {2}.+\n)+)/m)?.[1].trim().split('\n').map((l) => l.trim());
  assert.deepEqual(permisos, ['contents: read', 'pages: write', 'id-token: write']);
  assert.doesNotMatch(yml, /write-all|contents: write/);
  for (const linea of yml.split('\n').filter((l) => l.includes('uses:'))) {
    assert.match(linea, /@v\d+/, linea);
  }
});

test('el código y los ficheros del repositorio no contienen secretos evidentes', () => {
  const sospechoso = /(api[_-]?key|secret|token|password)\s*[:=]\s*['"][A-Za-z0-9_-]{12,}['"]/i;
  for (const ruta of [...ficheros('src'), ...ficheros('config'), ...ficheros('scripts'), '.env.example']) {
    assert.doesNotMatch(readFileSync(ruta, 'utf-8'), sospechoso, ruta);
  }
});

// --- Coherencia de la configuración ---

function hojas(objeto, prefijo = '') {
  return Object.entries(objeto).flatMap(([clave, valor]) =>
    valor !== null && typeof valor === 'object' && !Array.isArray(valor)
      ? hojas(valor, `${prefijo}${clave}.`)
      : [`${prefijo}${clave}`],
  );
}

test('cada parámetro tiene su etiqueta y las etiquetas no sobran', () => {
  assert.deepEqual(Object.keys(ETIQUETAS_PARAMETROS).sort(), hojas(PARAMETROS_POR_DEFECTO).sort());
});

test('las opciones y los parámetros vacíos apuntan a parámetros que existen', () => {
  const existentes = new Set(hojas(PARAMETROS_POR_DEFECTO));
  for (const ruta of [...Object.keys(OPCIONES_PARAMETROS), ...PARAMETROS_NULABLES]) {
    assert.ok(existentes.has(ruta), ruta);
  }
});

test('hay 12 luces con id único y todas tienen enlace de consulta', () => {
  const ids = LUCES.map((l) => l.id);
  assert.equal(new Set(ids).size, 12);
  for (const id of ids) assert.ok(ENLACES[id]?.length > 0, `sin enlace: ${id}`);
});

test('cada luz explica qué mide y las descripciones no sobran', () => {
  const ids = LUCES.map((l) => l.id);
  for (const id of ids) assert.ok(DESCRIPCIONES[id]?.length > 40, `sin descripción: ${id}`);
  assert.deepEqual(Object.keys(DESCRIPCIONES).sort(), [...ids].sort());
});

test('cada grupo de parámetros indica a qué semáforos afecta', () => {
  assert.deepEqual(Object.keys(GRUPOS_PARAMETROS).sort(), Object.keys(PARAMETROS_POR_DEFECTO).sort());
  const ids = new Set(LUCES.map((l) => l.id));
  for (const [grupo, definicion] of Object.entries(GRUPOS_PARAMETROS)) {
    assert.ok(definicion.afecta || definicion.luces?.length > 0, grupo);
    for (const id of definicion.luces ?? []) assert.ok(ids.has(id), `${grupo}: luz desconocida ${id}`);
  }
});

test('describirAfectados: un semáforo, varios o texto libre', () => {
  assert.equal(describirAfectados(GRUPOS_PARAMETROS.credito, LUCES), 'Semáforo 1');
  assert.equal(describirAfectados(GRUPOS_PARAMETROS.paro, LUCES), 'Semáforo 11b');
  assert.equal(describirAfectados(GRUPOS_PARAMETROS.regimenFed, LUCES), 'Semáforos 10, 11a y 11b');
  assert.match(describirAfectados(GRUPOS_PARAMETROS.ciclo, LUCES), /ciclo/);
});

test('partirEnlaces: la URL de la guía de FactSet se detecta y el punto final no forma parte', () => {
  const linea = GUIAS.factset[0];
  const url = partirEnlaces(linea).find((t) => t.url);
  assert.equal(url.url, 'https://insight.factset.com/topic/earnings');
  assert.equal(partirEnlaces(linea).map((t) => t.texto ?? t.url).join(''), linea);
  assert.deepEqual(partirEnlaces('Ver https://a.es/x.'), [{ texto: 'Ver ' }, { url: 'https://a.es/x' }, { texto: '.' }]);
  assert.deepEqual(partirEnlaces('sin enlaces'), [{ texto: 'sin enlaces' }]);
  assert.deepEqual(partirEnlaces('http://inseguro.es'), [{ texto: 'http://inseguro.es' }]);
});

test('el aviso de actualización de la portada coincide con la hora programada en el workflow', () => {
  const ruta = RUTAS_WORKFLOW.find((r) => existsSync(r));
  const yml = readFileSync(ruta, 'utf-8');
  const [minuto, hora] = yml.match(/cron: '(\d+) (\d+) \* \* 1-5'/).slice(1);
  const horaTexto = `${hora}:${minuto}`;
  assert.match(readFileSync('index.html', 'utf-8'), new RegExp(`lunes a viernes, hacia las ${horaTexto} UTC`));
});
