// Formulario de valores manuales de una luz. Solo presenta: el controlador valida y guarda.
import { el } from './dom.js';

const OPCIONES_COLOR = [
  ['', 'Calcular con los umbrales'],
  ['verde', 'Fijar verde'],
  ['ambar', 'Fijar ámbar'],
  ['rojo', 'Fijar rojo'],
];

export function crearFormularioManual(luzId, campos, valores, hoyIso, onGuardar) {
  const entradas = campos.map(({ clave, etiqueta }) => ({
    clave,
    input: el('input', { type: 'number', step: 'any', value: valores[clave] ?? '', id: `manual-${luzId}-${clave}` }),
    etiqueta,
  }));
  const fecha = el('input', { type: 'date', value: valores.fecha ?? hoyIso, id: `manual-${luzId}-fecha`, required: true });
  const color = el(
    'select',
    { id: `manual-${luzId}-color` },
    OPCIONES_COLOR.map(([valor, texto]) => el('option', { value: valor, texto, selected: valor === (valores.colorForzado ?? '') })),
  );

  const formulario = el(
    'form',
    {
      clase: 'formulario',
      onSubmit: (evento) => {
        evento.preventDefault();
        const resultado = { fecha: fecha.value, colorForzado: color.value || null };
        for (const { clave, input } of entradas) {
          if (input.value !== '') resultado[clave] = input.valueAsNumber;
        }
        onGuardar(luzId, resultado);
      },
    },
    entradas.map(({ etiqueta, input }) => el('label', {}, etiqueta, input)),
    el('label', {}, 'Fecha de revisión', fecha),
    el('label', {}, 'Color', color),
    el(
      'div',
      { clase: 'botones' },
      el('button', { type: 'submit', texto: 'Guardar' }),
      el('button', { type: 'button', clase: 'secundario', texto: 'Borrar', onClick: () => onGuardar(luzId, null) }),
    ),
  );
  return formulario;
}
