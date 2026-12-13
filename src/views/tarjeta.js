// Tarjeta de una luz: color, valor, fecha, enlaces, guía y formulario manual.
import { el, enlaceExterno, textoConEnlaces } from './dom.js';
import { NOMBRES_COLOR, CAMPOS_MANUALES } from '../models/luces.js';
import { GUIAS, ENLACES, DESCRIPCIONES } from '../../config/config.js';
import { crearFormularioManual } from './manual.js';

export function crearTarjeta(luz, { manual, hoyIso, onGuardarManual }) {
  const campos = CAMPOS_MANUALES[luz.id];
  const guia = [...(GUIAS[luz.id] ?? []), ...(luz.ajusteRegimen ? GUIAS.interpretacion : [])];

  return el(
    'article',
    { clase: `tarjeta color-${luz.color}` },
    el(
      'header',
      {},
      el('span', { clase: 'numero', texto: luz.numero }),
      el('h3', { texto: luz.nombre }),
      el('span', { clase: 'pastilla', texto: NOMBRES_COLOR[luz.color] }),
    ),
    el('p', { clase: 'descripcion', texto: DESCRIPCIONES[luz.id] }),
    el('p', { clase: 'texto', texto: luz.texto }),
    luz.explicacion && el('p', { clase: 'explicacion' }, el('strong', { texto: 'Por qué este color: ' }), luz.explicacion),
    el('p', { clase: 'meta', texto: textoMeta(luz) }),
    el('ul', { clase: 'enlaces' }, (ENLACES[luz.id] ?? []).map((e) => el('li', {}, enlaceExterno(e)))),
    guia.length > 0 &&
      el('details', {}, el('summary', { texto: 'Cómo interpretarlo' }), el('ul', {}, guia.map((g) => el('li', {}, textoConEnlaces(g))))),
    campos &&
      el(
        'details',
        {},
        el('summary', { texto: luz.tipo === 'auto' ? 'Valor manual (solo si falla la descarga)' : 'Introducir valor manual' }),
        crearFormularioManual(luz.id, campos, manual[luz.id] ?? {}, hoyIso, onGuardarManual),
      ),
  );
}

function textoMeta(luz) {
  const partes = [luz.fecha ? `Dato del ${luz.fecha}` : 'Sin fecha de dato'];
  if (luz.ajustado) {
    partes.push(`Color bruto: ${NOMBRES_COLOR[luz.colorBruto]} → ajustado por régimen de la Fed`);
  }
  return partes.join(' · ');
}
