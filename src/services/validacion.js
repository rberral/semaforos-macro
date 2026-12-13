// Validación de parámetros y valores manuales (entrada del usuario o de un fichero importado).
// Solo se aceptan las claves que existen en los valores por defecto: así un JSON malicioso
// no puede añadir propiedades inesperadas.
import { RELACIONES_PARAMETROS, OPCIONES_PARAMETROS, PARAMETROS_NULABLES } from '../../config/config.js';
import { CAMPOS_MANUALES } from '../models/luces.js';

const LIMITE_NUMERO = 1_000_000;
const PATRON_SIMBOLO = /^[A-Z0-9.^-]{1,10}$/;
const PATRON_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const COLORES_VALIDOS = ['verde', 'ambar', 'rojo'];

const esObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const esNumero = (v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= LIMITE_NUMERO;

function validarValor(defecto, valor, ruta) {
  if (Array.isArray(defecto)) {
    const ok = Array.isArray(valor) && valor.length <= 30 && valor.every((s) => PATRON_SIMBOLO.test(s));
    return ok ? { valor: [...valor] } : { error: `${ruta}: lista de símbolos no válida` };
  }
  if (valor === null && PARAMETROS_NULABLES.includes(ruta)) return { valor };
  if (defecto === null || typeof defecto === 'number') {
    return esNumero(valor) ? { valor } : { error: `${ruta}: debe ser un número` };
  }
  if (typeof defecto === 'boolean') {
    return typeof valor === 'boolean' ? { valor } : { error: `${ruta}: debe ser verdadero o falso` };
  }
  const opciones = OPCIONES_PARAMETROS[ruta];
  return opciones?.includes(valor) ? { valor } : { error: `${ruta}: opción no válida` };
}

function fusionar(defecto, usuario, ruta, errores) {
  const resultado = {};
  for (const [clave, valorDefecto] of Object.entries(defecto)) {
    const rutaClave = ruta ? `${ruta}.${clave}` : clave;
    const hayValor = esObjeto(usuario) && Object.hasOwn(usuario, clave);
    if (esObjeto(valorDefecto)) {
      resultado[clave] = fusionar(valorDefecto, hayValor ? usuario[clave] : undefined, rutaClave, errores);
      continue;
    }
    resultado[clave] = Array.isArray(valorDefecto) ? [...valorDefecto] : valorDefecto;
    if (!hayValor) continue;
    const { valor, error } = validarValor(valorDefecto, usuario[clave], rutaClave);
    if (error) errores.push(error);
    else resultado[clave] = valor;
  }
  return resultado;
}

function obtener(objeto, ruta) {
  return ruta.split('.').reduce((acc, clave) => acc[clave], objeto);
}

// Devuelve parámetros completos y válidos; lo que no valida vuelve al valor por defecto.
export function validarParametros(defecto, usuario) {
  const errores = [];
  const parametros = fusionar(defecto, usuario, '', errores);

  for (const [menor, mayor] of RELACIONES_PARAMETROS) {
    if (obtener(parametros, menor) > obtener(parametros, mayor)) {
      errores.push(`${menor} no puede ser mayor que ${mayor}`);
      // Se restauran ambos al valor por defecto para no dejar umbrales incoherentes.
      asignar(parametros, menor, obtener(defecto, menor));
      asignar(parametros, mayor, obtener(defecto, mayor));
    }
  }
  return { parametros, errores };
}

function asignar(objeto, ruta, valor) {
  const claves = ruta.split('.');
  const ultima = claves.pop();
  obtener(objeto, claves.join('.'))[ultima] = valor;
}

// Valores manuales: { luzId: { fecha, colorForzado, ...campos numéricos } }
export function validarManual(manual) {
  const errores = [];
  const limpio = {};
  if (!esObjeto(manual)) return { manual: limpio, errores };

  for (const [luzId, campos] of Object.entries(CAMPOS_MANUALES)) {
    if (!Object.hasOwn(manual, luzId) || !esObjeto(manual[luzId])) continue;
    const entrada = manual[luzId];
    const salida = {};

    for (const { clave } of campos) {
      if (entrada[clave] === null || entrada[clave] === undefined) continue;
      if (esNumero(entrada[clave])) salida[clave] = entrada[clave];
      else errores.push(`${luzId}.${clave}: debe ser un número`);
    }
    if (COLORES_VALIDOS.includes(entrada.colorForzado)) salida.colorForzado = entrada.colorForzado;
    if (typeof entrada.fecha === 'string' && PATRON_FECHA.test(entrada.fecha)) salida.fecha = entrada.fecha;
    else if (entrada.fecha != null) errores.push(`${luzId}.fecha: formato AAAA-MM-DD`);

    limpio[luzId] = salida;
  }
  return { manual: limpio, errores };
}
