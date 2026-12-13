// Comprobación de antigüedad de los datos.

const MS_POR_DIA = 24 * 60 * 60 * 1000;

// fecha: 'AAAA-MM-DD'. hoy: Date.
export function diasDeAntiguedad(fecha, hoy) {
  const momento = Date.parse(`${fecha}T00:00:00Z`);
  if (Number.isNaN(momento)) return null;
  return Math.floor((hoy.getTime() - momento) / MS_POR_DIA);
}

export function estaObsoleto(fecha, hoy, maxDias) {
  const dias = diasDeAntiguedad(fecha, hoy);
  return dias === null || dias > maxDias;
}
