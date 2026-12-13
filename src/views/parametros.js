// Panel de parámetros: genera un formulario a partir de la configuración por defecto.
// Solo presenta: al aplicar, entrega al controlador un objeto con la misma forma que los parámetros.
import { el } from './dom.js';
import { ETIQUETAS_PARAMETROS, OPCIONES_PARAMETROS, PARAMETROS_NULABLES, GRUPOS_PARAMETROS } from '../../config/config.js';
import { LUCES } from '../models/luces.js';
import { describirAfectados } from '../services/formato.js';

// visible: si el panel empieza desplegado. onCambioVisibilidad(visible) avisa al controlador sin repintar,
// para no perder lo que el usuario haya escrito en los campos.
export function crearPanelParametros(parametros, { visible, onCambioVisibilidad, onAplicar, onRestaurar, onExportar, onImportar }) {
  const campos = []; // { ruta, leer }
  const grupos = Object.entries(parametros).map(([grupo, valores]) =>
    el(
      'fieldset',
      {},
      el(
        'legend',
        {},
        GRUPOS_PARAMETROS[grupo]?.nombre ?? grupo,
        GRUPOS_PARAMETROS[grupo] && el('span', { clase: 'afecta', texto: describirAfectados(GRUPOS_PARAMETROS[grupo], LUCES) }),
      ),
      Object.entries(valores).map(([clave, valor]) => crearCampo(`${grupo}.${clave}`, valor, campos)),
    ),
  );

  const importar = el('input', {
    type: 'file',
    accept: 'application/json,.json',
    id: 'importar',
    onChange: async (evento) => {
      const archivo = evento.target.files[0];
      if (archivo) onImportar(await archivo.text());
      evento.target.value = '';
    },
  });

  const contenido = el(
    'div',
    { id: 'contenido-parametros', hidden: !visible },
    el('h2', { texto: 'Parámetros y umbrales' }),
    el('p', { clase: 'meta', texto: 'Los cambios se guardan solo en este navegador. Puedes exportarlos para llevarlos a otro equipo.' }),
    el(
      'form',
      {
        onSubmit: (evento) => {
          evento.preventDefault();
          const entrada = {};
          for (const { ruta, leer } of campos) asignar(entrada, ruta, leer());
          onAplicar(entrada);
        },
      },
      el('div', { clase: 'rejilla-parametros' }, grupos),
      el(
        'div',
        { clase: 'botones' },
        el('button', { type: 'submit', texto: 'Aplicar parámetros' }),
        el('button', { type: 'button', clase: 'secundario', texto: 'Restaurar valores por defecto', onClick: onRestaurar }),
        el('button', { type: 'button', clase: 'secundario', texto: 'Exportar configuración', onClick: onExportar }),
        el('label', { clase: 'boton-archivo', for: 'importar' }, 'Importar configuración'),
        importar,
      ),
    ),
  );

  const alternar = el('button', {
    type: 'button',
    clase: 'secundario alternar',
    'aria-controls': 'contenido-parametros',
    'aria-expanded': String(visible),
    onClick: () => {
      const ahoraVisible = contenido.hidden;
      contenido.hidden = !ahoraVisible;
      alternar.setAttribute('aria-expanded', String(ahoraVisible));
      alternar.textContent = textoBoton(ahoraVisible);
      onCambioVisibilidad(ahoraVisible);
    },
    texto: textoBoton(visible),
  });

  return el('section', { clase: 'parametros', 'aria-label': 'Parámetros' }, alternar, contenido);
}

const textoBoton = (visible) => (visible ? 'Ocultar parámetros y umbrales' : 'Mostrar parámetros y umbrales');

function crearCampo(ruta, valor, campos) {
  const etiqueta = ETIQUETAS_PARAMETROS[ruta] ?? ruta;
  const id = `param-${ruta}`;
  const opciones = OPCIONES_PARAMETROS[ruta];

  let entrada;
  let leer;
  if (opciones) {
    entrada = el('select', { id }, opciones.map((o) => el('option', { value: o, texto: o, selected: o === valor })));
    leer = () => entrada.value;
  } else if (typeof valor === 'boolean') {
    entrada = el('input', { type: 'checkbox', id, checked: valor });
    leer = () => entrada.checked;
  } else if (Array.isArray(valor)) {
    entrada = el('input', { type: 'text', id, value: valor.join(', ') });
    leer = () => entrada.value.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
  } else {
    entrada = el('input', { type: 'number', step: 'any', id, value: valor ?? '' });
    leer = () => (entrada.value === '' && PARAMETROS_NULABLES.includes(ruta) ? null : entrada.valueAsNumber);
  }
  campos.push({ ruta, leer });
  return el('label', { for: id }, etiqueta, entrada);
}

function asignar(objeto, ruta, valor) {
  const claves = ruta.split('.');
  const ultima = claves.pop();
  let destino = objeto;
  for (const clave of claves) destino = destino[clave] ??= {};
  destino[ultima] = valor;
}
