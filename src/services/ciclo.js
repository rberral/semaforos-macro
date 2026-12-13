// Agregación del estado del ciclo a partir de las luces ya evaluadas.
import { COLORES } from '../models/luces.js';

export const ESTADOS_CICLO = Object.freeze({
  NORMAL: 'normal',
  BACHE: 'bache',
  CAMBIO: 'cambio',
});

// Las luces en gris no cuentan en ningún recuento.
export function resumirCiclo(luces, p) {
  const contar = (color) => luces.filter((l) => l.color === color).length;
  const rojas = contar(COLORES.ROJO);
  const ambar = contar(COLORES.AMBAR);

  return {
    rojas,
    ambar,
    verdes: contar(COLORES.VERDE),
    grises: contar(COLORES.GRIS),
    puntuacion: rojas * p.pesoRojo + ambar * p.pesoAmbar,
    estado: estadoPorRojas(rojas, p),
  };
}

function estadoPorRojas(rojas, p) {
  if (rojas >= p.cambioDesde) return ESTADOS_CICLO.CAMBIO;
  if (rojas >= p.bacheDesde) return ESTADOS_CICLO.BACHE;
  return ESTADOS_CICLO.NORMAL;
}

export const TEXTOS_ESTADO = Object.freeze({
  [ESTADOS_CICLO.NORMAL]: 'Ciclo normal',
  [ESTADOS_CICLO.BACHE]: 'Posible bache dentro del ciclo',
  [ESTADOS_CICLO.CAMBIO]: 'Posible cambio de ciclo',
});
