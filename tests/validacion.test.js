import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PARAMETROS_POR_DEFECTO } from '../config/config.js';
import { validarParametros, validarManual } from '../src/services/validacion.js';
import { crearAlmacen, interpretar, serializar } from '../src/services/almacenamiento.js';

test('sin entrada devuelve los valores por defecto', () => {
  const { parametros, errores } = validarParametros(PARAMETROS_POR_DEFECTO, undefined);
  assert.deepEqual(parametros, PARAMETROS_POR_DEFECTO);
  assert.deepEqual(errores, []);
});

test('acepta cambios válidos y descarta los no válidos', () => {
  const { parametros, errores } = validarParametros(PARAMETROS_POR_DEFECTO, {
    move: { rojoDesde: 130, ambarDesde: 'mucho' },
    sectores: { modo: 'otro', defensivos: ['XLP', 'XLV'] },
    bancos: { nivelRojo: null },
  });
  assert.equal(parametros.move.rojoDesde, 130);
  assert.equal(parametros.move.ambarDesde, 115); // inválido → defecto
  assert.equal(parametros.sectores.modo, 'ambos');
  assert.deepEqual(parametros.sectores.defensivos, ['XLP', 'XLV']);
  assert.equal(parametros.bancos.nivelRojo, null);
  assert.equal(errores.length, 2);
});

test('ignora claves desconocidas y no contamina prototipos', () => {
  const entrada = JSON.parse('{"__proto__": {"polluted": true}, "intruso": 1, "move": {"__proto__": {"x": 1}}}');
  const { parametros } = validarParametros(PARAMETROS_POR_DEFECTO, entrada);
  assert.equal(parametros.intruso, undefined);
  assert.equal({}.polluted, undefined);
  assert.equal(Object.hasOwn(parametros, '__proto__'), false);
});

test('rechaza valores no finitos, enormes y relaciones incoherentes', () => {
  const { parametros, errores } = validarParametros(PARAMETROS_POR_DEFECTO, {
    credito: { ambarDesde: 9, rojoDesde: 2 },
    bono10: { rojoDesde: 1e12 },
  });
  assert.equal(parametros.credito.ambarDesde, 3.5);
  assert.equal(parametros.credito.rojoDesde, 4);
  assert.equal(parametros.bono10.rojoDesde, 5);
  assert.ok(errores.length >= 2);
});

test('símbolos de la lista de defensivos con formato no válido se rechazan', () => {
  const { parametros, errores } = validarParametros(PARAMETROS_POR_DEFECTO, {
    sectores: { defensivos: ['<script>'] },
  });
  assert.deepEqual(parametros.sectores.defensivos, ['XLP', 'XLU', 'XLV']);
  assert.equal(errores.length, 1);
});

test('valores manuales: solo campos conocidos, números finitos, fecha y color válidos', () => {
  const { manual, errores } = validarManual({
    ism: { manufacturas: 51.2, servicios: 'x', fecha: '2026-12-11', colorForzado: 'azul', otro: 1 },
    intruso: { a: 1 },
  });
  assert.deepEqual(manual, { ism: { manufacturas: 51.2, fecha: '2026-12-11' } });
  assert.equal(errores.length, 1);
});

test('valores manuales: fecha con formato incorrecto se informa', () => {
  const { manual, errores } = validarManual({ factset: { crecimiento: 4, fecha: '11/12/2026' } });
  assert.equal(manual.factset.fecha, undefined);
  assert.equal(errores.length, 1);
});

test('almacén: guardar, cargar y borrar con un almacenamiento simulado', () => {
  const datos = new Map();
  const storage = {
    getItem: (k) => datos.get(k) ?? null,
    setItem: (k, v) => datos.set(k, v),
    removeItem: (k) => datos.delete(k),
  };
  const almacen = crearAlmacen(storage);
  const estado = almacen.cargar();
  estado.parametros.move.rojoDesde = 130;
  estado.manual = { factset: { crecimiento: 3, fecha: '2026-12-11' } };
  assert.equal(almacen.guardar(estado), true);

  const recargado = almacen.cargar();
  assert.equal(recargado.parametros.move.rojoDesde, 130);
  assert.equal(recargado.manual.factset.crecimiento, 3);

  almacen.borrar();
  assert.equal(almacen.cargar().parametros.move.rojoDesde, 140);
});

test('almacén: si el almacenamiento falla o contiene basura, no se rompe', () => {
  const roto = {
    getItem: () => {
      throw new Error('bloqueado');
    },
    setItem: () => {
      throw new Error('lleno');
    },
    removeItem: () => {},
  };
  const almacen = crearAlmacen(roto);
  assert.equal(almacen.cargar().parametros.move.rojoDesde, 140);
  assert.equal(almacen.guardar({ parametros: {}, manual: {} }), false);

  const conBasura = { getItem: () => '{no json', setItem() {}, removeItem() {} };
  assert.equal(crearAlmacen(conBasura).cargar().parametros.move.rojoDesde, 140);
});

test('importar: JSON válido, inválido y demasiado grande', () => {
  const bueno = serializar({ parametros: { move: { rojoDesde: 125 } }, manual: {} });
  assert.equal(interpretar(bueno).estado.parametros.move.rojoDesde, 125);
  assert.equal(interpretar('{no es json').estado, null);
  assert.equal(interpretar('x'.repeat(200_000)).estado, null);
});
