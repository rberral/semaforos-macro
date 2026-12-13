// Guardado en el navegador (localStorage) de parámetros y valores manuales.
// El almacenamiento se inyecta para poder probarlo y porque puede no estar disponible o fallar.
import { PARAMETROS_POR_DEFECTO, CLAVE_ALMACEN, VERSION_CONFIG } from '../../config/config.js';
import { validarParametros, validarManual } from './validacion.js';

const TAMANO_MAXIMO = 100_000;

export function crearAlmacen(storage) {
  function cargar() {
    const vacio = { parametros: validarParametros(PARAMETROS_POR_DEFECTO, {}).parametros, manual: {} };
    try {
      const texto = storage?.getItem(CLAVE_ALMACEN);
      if (!texto) return vacio;
      return interpretar(texto).estado ?? vacio;
    } catch {
      return vacio;
    }
  }

  function guardar(estado) {
    try {
      storage.setItem(CLAVE_ALMACEN, serializar(estado));
      return true;
    } catch {
      return false;
    }
  }

  function borrar() {
    try {
      storage.removeItem(CLAVE_ALMACEN);
    } catch {
      /* sin almacenamiento: no hay nada que borrar */
    }
  }

  return { cargar, guardar, borrar };
}

export function serializar({ parametros, manual }) {
  return JSON.stringify({ version: VERSION_CONFIG, parametros, manual }, null, 2);
}

// Interpreta un texto JSON (del almacén o de un fichero importado) y lo valida.
export function interpretar(texto) {
  if (typeof texto !== 'string' || texto.length > TAMANO_MAXIMO) {
    return { estado: null, errores: ['El fichero es demasiado grande o no es texto'] };
  }
  let datos;
  try {
    datos = JSON.parse(texto);
  } catch {
    return { estado: null, errores: ['El fichero no es un JSON válido'] };
  }
  const p = validarParametros(PARAMETROS_POR_DEFECTO, datos?.parametros);
  const m = validarManual(datos?.manual);
  return { estado: { parametros: p.parametros, manual: m.manual }, errores: [...p.errores, ...m.errores] };
}
