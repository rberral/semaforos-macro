// Evalúa las 12 luces a partir de los datos descargados, los valores manuales y los parámetros.
// Es lógica pura (sin red ni DOM): la usan la web y los tests.
import { LUCES, COLORES, NOMBRES_COLOR } from '../models/luces.js';
import { gris, colorAscendente, colorDescendente, peorColor, ajustarPorRegimen } from './colores.js';
import { estaObsoleto } from './frescura.js';
import { numero } from './formato.js';
import { explicarLuz, explicarGeneral } from './explicaciones.js';
import { evaluarTendenciaSemanal } from './reglasTendencia.js';
import { evaluarSectores } from './reglasSectores.js';
import {
  evaluarOcde,
  valoresOcde,
  colorOcdePorVariacion,
  evaluarParo,
  evaluarNfp,
  nfpDesdeNivel,
  evaluarFactset,
  evaluarIsm,
} from './reglasEconomia.js';

const COLORES_FORZABLES = [COLORES.VERDE, COLORES.AMBAR, COLORES.ROJO];

export function evaluarLuces({ datos, manual = {}, parametros, hoy }) {
  const contexto = { datos: datos?.indicadores ?? {}, manual, p: parametros, hoy };
  return LUCES.map((luz) => evaluarLuz(luz, contexto));
}

function evaluarLuz(luz, contexto) {
  const { p, hoy } = contexto;
  const manualLuz = contexto.manual[luz.id] ?? {};
  const forzado = COLORES_FORZABLES.includes(manualLuz.colorForzado) ? manualLuz.colorForzado : null;

  let res = EVALUADORES[luz.id](contexto, manualLuz);
  let fecha = res.fecha ?? null;
  let colorBruto = res.color;
  let ajustado = false;
  let explicacion = null;
  const partes = res.partes ?? [];

  if (forzado) {
    res = { ...res, color: forzado, texto: `${res.texto} · color fijado a mano` };
    colorBruto = forzado;
    fecha = manualLuz.fecha ?? fecha;
    explicacion = explicarGeneral('forzado');
  } else if (res.color !== COLORES.GRIS && fecha) {
    const limite = p.frescuraDias[res.frescura ?? luz.frescura];
    if (estaObsoleto(fecha, hoy, limite)) {
      res = gris(`${res.texto} · dato desactualizado`);
      colorBruto = COLORES.GRIS;
      explicacion = explicarGeneral('obsoleto', { fecha, dias: limite });
    }
  }

  if (explicacion === null) {
    if (res.color === COLORES.GRIS) {
      explicacion = explicarGeneral('gris', { texto: res.texto });
    } else {
      if (luz.ajusteRegimen) ({ color: res.color, ajustado } = ajustarPorRegimen(res.color, p.regimenFed));
      const ajuste = ajustado ? ` ${explicarGeneral('ajustado', { colorBruto: NOMBRES_COLOR[colorBruto].toLowerCase() })}` : '';
      explicacion = explicarLuz(luz.id, partes) + ajuste;
    }
  }

  return {
    id: luz.id,
    numero: luz.numero,
    nombre: luz.nombre,
    tipo: luz.tipo,
    color: res.color,
    colorBruto,
    ajustado,
    texto: res.texto,
    explicacion,
    motivos: partes.map((x) => x.motivo),
    fecha,
  };
}

// --- Evaluadores por luz. Cada uno devuelve {color, texto, fecha?} ---

function conDato(clave, evaluar) {
  return ({ datos }) => {
    const dato = datos[clave];
    if (!dato) return gris('Sin datos todavía');
    if (dato.estado !== 'ok') return gris(`Sin datos: ${dato.error ?? 'fallo en la descarga'}`);
    return { ...evaluar(dato), fecha: dato.fecha };
  };
}

function porUmbral(clave, unidad = '') {
  return ({ datos, p }) => {
    const dato = datos[clave];
    if (!dato) return gris('Sin datos todavía');
    if (dato.estado !== 'ok') return gris(`Sin datos: ${dato.error ?? 'fallo en la descarga'}`);
    const color = colorAscendente(dato.valor, p[clave]);
    const partes = [{ motivo: color, valores: { valor: dato.valor, ...p[clave] } }];
    return { color, texto: `${numero(dato.valor)}${unidad}`, partes, fecha: dato.fecha };
  };
}

function porAmplitud(clave) {
  return ({ datos, p }) => {
    const dato = datos[clave];
    if (!dato) return gris('Sin datos todavía');
    if (dato.estado !== 'ok') return gris(`Sin datos: ${dato.error ?? 'fallo en la descarga'}`);
    const color = colorDescendente(dato.valor, p[clave]);
    const partes = [{ motivo: color, valores: { valor: dato.valor, ...p[clave] } }];
    return { color, texto: `${numero(dato.valor, 1)} % de ${dato.validos} empresas`, partes, fecha: dato.fecha };
  };
}

function tendencia(clave) {
  return (contexto) =>
    conDato(clave, (dato) =>
      evaluarTendenciaSemanal(
        dato.semanal.map((s) => s.cierre),
        contexto.p[clave],
      ),
    )(contexto);
}

// Prioridad: descarga automática; si falla, el valor introducido a mano.
function evaluarOcdeLuz({ datos, p }, manualLuz) {
  const dato = datos.ocde;
  if (dato?.estado === 'ok') return { ...evaluarOcde(dato.serie, p.ocde), fecha: dato.fecha };
  if (typeof manualLuz.variacion === 'number' && manualLuz.fecha) {
    const color = colorOcdePorVariacion(manualLuz.variacion, p.ocde);
    return {
      color,
      texto: `Variación introducida a mano: ${numero(manualLuz.variacion)} puntos`,
      partes: [{ motivo: color, valores: valoresOcde(manualLuz.variacion, p.ocde) }],
      fecha: manualLuz.fecha,
    };
  }
  return gris(`Sin datos: ${dato?.error ?? 'sin descarga'}. Puedes introducir la variación a mano.`);
}

function evaluarFactsetLuz({ p }, manualLuz) {
  if (typeof manualLuz.crecimiento !== 'number' || !manualLuz.fecha) return gris('Pendiente de revisión manual');
  return { ...evaluarFactset(manualLuz.crecimiento, p.factset), fecha: manualLuz.fecha };
}

// Prioridad: descarga automática; si falla, los valores introducidos a mano.
function evaluarIsmLuz({ datos, p }, manualLuz) {
  const auto = datos.ism;
  if (auto?.estado === 'ok') {
    const valores = { manufacturas: auto.manufacturas?.valor, servicios: auto.servicios?.valor };
    const res = evaluarIsm(valores, p.ism);
    const texto = auto.aviso ? `${res.texto} · ${auto.aviso}` : res.texto;
    return { ...res, texto, fecha: auto.fecha, frescura: 'publicacionMensual' };
  }
  if (!manualLuz.fecha) {
    return gris(`Sin datos: ${auto?.error ?? 'sin descarga'}. Puedes introducir los valores a mano.`);
  }
  return { ...evaluarIsm(manualLuz, p.ism), fecha: manualLuz.fecha };
}

// NFP y su consenso: descarga automática (misma fuente, primera lectura) o, si falla, consenso manual vigente.
function leerNfp({ datos, p, hoy }, manualLuz, nivelNfp) {
  const auto = datos.nfpConsenso;
  if (auto?.estado === 'ok' && !estaObsoleto(auto.fecha, hoy, p.frescuraDias.publicacionMensual)) {
    return { real: auto.real, consenso: auto.consenso };
  }
  const manualVigente =
    typeof manualLuz.nfpConsenso === 'number' && manualLuz.fecha && !estaObsoleto(manualLuz.fecha, hoy, p.frescuraDias.manual);
  return manualVigente ? { real: nfpDesdeNivel(nivelNfp), consenso: manualLuz.nfpConsenso } : null;
}

// Empleo: el paro viene de FRED; el NFP y su consenso, de TradingEconomics (o manual si falla).
function evaluarEmpleoLuz(contexto, manualLuz) {
  const { datos, p } = contexto;
  const dato = datos.empleo;
  if (!dato) return gris('Sin datos todavía');
  if (dato.estado !== 'ok') return gris(`Sin datos: ${dato.error ?? 'fallo en la descarga'}`);

  const nfp = leerNfp(contexto, manualLuz, dato.nfp);
  const sinConsenso = { ...gris('NFP sin consenso vigente'), partes: [{ motivo: 'nfp-sinconsenso', valores: {} }] };
  const resultados = [evaluarParo(dato.paro, p.paro), nfp ? evaluarNfp(nfp.real, nfp.consenso) : sinConsenso];

  return {
    color: peorColor(resultados.map((x) => x.color)),
    texto: resultados.map((x) => x.texto).join(' | '),
    partes: resultados.flatMap((x) => x.partes),
    fecha: dato.fecha,
  };
}

const EVALUADORES = {
  credito: porUmbral('credito', ' puntos'),
  move: porUmbral('move'),
  bono10: porUmbral('bono10', ' %'),
  bancos: tendencia('bancos'),
  amplitud: tendencia('amplitud'),
  s5fi: porAmplitud('s5fi'),
  s5th: porAmplitud('s5th'),
  sectores: (contexto) => conDato('sectores', (dato) => evaluarSectores(dato, contexto.p.sectores))(contexto),
  ocde: evaluarOcdeLuz,
  factset: evaluarFactsetLuz,
  ism: evaluarIsmLuz,
  empleo: evaluarEmpleoLuz,
};
