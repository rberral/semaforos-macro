// Rotación entre sectores (luz 8): líderes del mes y ratio cíclico/defensivo (XLY/XLP).
import { COLORES } from '../models/luces.js';
import { media } from './medias.js';
import { gris, resultado, peorColor } from './colores.js';
import { numero, conSigno } from './formato.js';

export function evaluarSectores(datos, p) {
  const componentes = [];
  if (p.modo !== 'ratio') componentes.push(evaluarLideres(datos.series, p));
  if (p.modo !== 'lideres') componentes.push(evaluarRatio(datos.series, p));

  const color = peorColor(componentes.map((c) => c.color));
  const texto = componentes.map((c) => c.texto).join(' | ');
  return resultado(color, texto, componentes.flatMap((c) => c.partes));
}

export function evaluarLideres(series, p) {
  const rentabilidades = [];
  for (const [simbolo, cierres] of Object.entries(series)) {
    if (cierres.length <= p.diasRentabilidad) continue;
    const inicial = cierres[cierres.length - 1 - p.diasRentabilidad];
    rentabilidades.push({ simbolo, pct: (cierres[cierres.length - 1] / inicial - 1) * 100 });
  }
  if (rentabilidades.length < p.numeroLideres) return gris('Líderes: histórico insuficiente');

  const lideres = rentabilidades.sort((a, b) => b.pct - a.pct).slice(0, p.numeroLideres);
  const defensivos = lideres.filter((l) => p.defensivos.includes(l.simbolo)).length;
  const lista = lideres.map((l) => `${l.simbolo} ${conSigno(l.pct)} %`).join(', ');
  const texto = `Líderes (${p.diasRentabilidad} ses.): ${lista} · defensivos: ${defensivos}`;

  const valores = {
    numeroLideres: p.numeroLideres,
    diasRentabilidad: p.diasRentabilidad,
    lideres: lista,
    defensivos,
    ambarDefensivos: p.ambarDefensivos,
    rojoDefensivos: p.rojoDefensivos,
  };
  const con = (color) => resultado(color, texto, [{ motivo: `lideres-${color}`, valores }]);
  if (defensivos >= p.rojoDefensivos) return con(COLORES.ROJO);
  if (defensivos >= p.ambarDefensivos) return con(COLORES.AMBAR);
  return con(COLORES.VERDE);
}

export function evaluarRatio(series, p) {
  const { XLY: ciclico, XLP: defensivo } = series;
  if (!ciclico || !defensivo) return gris('Ratio XLY/XLP: faltan datos');
  const ratios = ciclico.map((valor, i) => valor / defensivo[i]);
  const necesarias = Math.max(p.diasMediaRatio, p.diasPendienteRatio + 1);
  if (ratios.length < necesarias) return gris('Ratio XLY/XLP: histórico insuficiente');

  const ultimo = ratios[ratios.length - 1];
  const distanciaPct = (ultimo / media(ratios, p.diasMediaRatio) - 1) * 100;
  const sube = ultimo > ratios[ratios.length - 1 - p.diasPendienteRatio];
  const texto = `Ratio XLY/XLP ${numero(ultimo, 3)} (${conSigno(distanciaPct)} % vs media, ${sube ? 'sube' : 'cae'})`;

  const valores = { distancia: conSigno(distanciaPct), tendencia: sube ? 'sube' : 'cae' };
  const con = (color) => resultado(color, texto, [{ motivo: `ratio-${color}`, valores }]);
  if (distanciaPct > p.margenRatioPct && sube) return con(COLORES.VERDE);
  if (distanciaPct < -p.margenRatioPct && !sube) return con(COLORES.ROJO);
  return con(COLORES.AMBAR);
}
