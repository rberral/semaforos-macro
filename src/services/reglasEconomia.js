// Reglas de las luces económicas: OCDE, paro, NFP, FactSet e ISM.
import { COLORES } from '../models/luces.js';
import { redondear } from './medias.js';
import { gris, resultado, colorAscendente, colorDescendente, peorColor } from './colores.js';
import { numero, conSigno } from './formato.js';

// serie: [{fecha, valor}] mensual, de más antigua a más reciente.
function variacionEnVentana(serie, ventanaMeses) {
  if (serie.length <= ventanaMeses) return null;
  const ultimo = serie[serie.length - 1].valor;
  return redondear(ultimo - serie[serie.length - 1 - ventanaMeses].valor);
}

export function colorOcdePorVariacion(variacion, p) {
  if (variacion > p.tolerancia) return COLORES.VERDE;
  if (variacion < -p.tolerancia) return COLORES.ROJO;
  return COLORES.AMBAR;
}

export function evaluarOcde(serie, p) {
  const variacion = variacionEnVentana(serie, p.ventanaMeses);
  if (variacion === null) return gris('OCDE: histórico insuficiente');
  const texto = `Indicador adelantado ${numero(serie[serie.length - 1].valor)} · ${conSigno(variacion, 2)} en ${p.ventanaMeses} meses`;
  const color = colorOcdePorVariacion(variacion, p);
  return resultado(color, texto, [{ motivo: color, valores: valoresOcde(variacion, p) }]);
}

// Variación (con signo) y parámetros que usa la explicación de la OCDE. También la usa el valor manual.
export function valoresOcde(variacion, p) {
  return { variacion: conSigno(variacion, 2), ventana: p.ventanaMeses, tolerancia: p.tolerancia };
}

// Regla de Sahm simplificada: sube el paro en la ventana.
export function evaluarParo(serie, p) {
  const variacion = variacionEnVentana(serie, p.ventanaMeses);
  if (variacion === null) return gris('Paro: histórico insuficiente');
  const texto = `Paro ${numero(serie[serie.length - 1].valor, 1)} % (${conSigno(variacion, 1)} en ${p.ventanaMeses} meses)`;
  const valores = {
    valor: numero(serie[serie.length - 1].valor, 1),
    variacion: conSigno(variacion, 1),
    ventana: p.ventanaMeses,
    ambarSube: p.ambarSube,
    rojoSube: p.rojoSube,
  };
  const con = (color) => resultado(color, texto, [{ motivo: `paro-${color}`, valores }]);
  if (variacion >= p.rojoSube) return con(COLORES.ROJO);
  if (variacion >= p.ambarSube) return con(COLORES.AMBAR);
  return con(COLORES.VERDE);
}

// payems: nivel de empleo en miles. El NFP es la diferencia con el mes anterior.
export function nfpDesdeNivel(payems) {
  if (payems.length < 2) return null;
  return payems[payems.length - 1].valor - payems[payems.length - 2].valor;
}

// real y consenso en miles de empleos.
export function evaluarNfp(real, consenso) {
  if (real === null) return gris('NFP: histórico insuficiente');
  const texto = `NFP ${numero(real, 0)} mil (consenso ${numero(consenso, 0)} mil)`;
  const color = real >= consenso ? COLORES.VERDE : COLORES.AMBAR;
  return resultado(color, texto, [{ motivo: `nfp-${color}`, valores: { real, consenso } }]);
}

export function evaluarFactset(crecimiento, p) {
  const texto = `Crecimiento de beneficios ${numero(crecimiento, 1)} %`;
  const valores = { crecimiento: conSigno(crecimiento, 1), verdeDesde: p.verdeDesde, ambarDesde: p.ambarDesde };
  const con = (color) => resultado(color, texto, [{ motivo: color, valores }]);
  if (crecimiento >= p.verdeDesde) return con(COLORES.VERDE);
  if (crecimiento >= p.ambarDesde) return con(COLORES.AMBAR);
  return con(COLORES.ROJO);
}

// Los valores no introducidos (null) se ignoran. Color final: el peor.
export function evaluarIsm({ manufacturas, servicios }, p) {
  const indices = [
    ['manufacturas', 'Manufacturas', manufacturas],
    ['servicios', 'Servicios', servicios],
  ].filter(([, , valor]) => typeof valor === 'number');
  if (indices.length === 0) return gris('Sin valores del ISM');

  const colores = indices.map(([, , valor]) => colorDescendente(valor, { verdeDesde: p.verdeDesde }));
  const texto = indices.map(([, nombre, valor]) => `${nombre} ${numero(valor, 1)}`).join(' · ');
  const partes = indices.map(([clave, , valor], i) => ({
    motivo: `${clave}-${colores[i]}`,
    valores: { valor: numero(valor, 1), verdeDesde: p.verdeDesde },
  }));
  return resultado(peorColor(colores), texto, partes);
}
