// Definición de las 12 luces. Es solo datos: la lógica vive en src/services.
// tipo: 'auto' (datos descargados, con valor manual de respaldo) o 'manual' (los introduce el usuario).
// frescura: clave de frescuraDias en los parámetros.
// ajusteRegimen: si un verde puede pasar a ámbar cuando la Fed sube tipos.

export const COLORES = Object.freeze({ VERDE: 'verde', AMBAR: 'ambar', ROJO: 'rojo', GRIS: 'gris' });

export const LUCES = Object.freeze([
  { id: 'credito', numero: '1', nombre: 'Crédito (high yield)', tipo: 'auto', frescura: 'diario' },
  { id: 'move', numero: '2', nombre: 'MOVE (volatilidad de bonos)', tipo: 'auto', frescura: 'diario' },
  { id: 'bono10', numero: '3', nombre: 'Bono a 10 años', tipo: 'auto', frescura: 'diario' },
  { id: 'bancos', numero: '4', nombre: 'Bancos (BKX, semanal)', tipo: 'auto', frescura: 'diario' },
  { id: 'amplitud', numero: '5', nombre: 'Amplitud (tendencia S&P 500)', tipo: 'auto', frescura: 'diario' },
  { id: 's5fi', numero: '6', nombre: 'S5FI (sobre media 50)', tipo: 'auto', frescura: 'diario' },
  { id: 's5th', numero: '7', nombre: 'S5TH (sobre media 200)', tipo: 'auto', frescura: 'diario' },
  { id: 'sectores', numero: '8', nombre: 'Sectores (rotación)', tipo: 'auto', frescura: 'diario' },
  { id: 'ocde', numero: '9', nombre: 'Economía (OCDE, G7)', tipo: 'auto', frescura: 'ocde', permiteManual: true },
  { id: 'factset', numero: '10', nombre: 'Beneficios S&P 500 (FactSet)', tipo: 'manual', frescura: 'manual', ajusteRegimen: true },
  { id: 'ism', numero: '11a', nombre: 'ISM (manufacturas y servicios)', tipo: 'auto', frescura: 'manual', ajusteRegimen: true },
  { id: 'empleo', numero: '11b', nombre: 'Empleo (NFP y paro)', tipo: 'auto', frescura: 'empleoMensual', ajusteRegimen: true },
]);

// Campos que el usuario introduce a mano, por luz. Todos los números son opcionales.
export const CAMPOS_MANUALES = Object.freeze({
  ocde: [{ clave: 'variacion', etiqueta: 'Variación del indicador en la ventana (puntos), solo si falla la descarga' }],
  factset: [{ clave: 'crecimiento', etiqueta: 'Crecimiento blended de beneficios (%)' }],
  ism: [
    { clave: 'manufacturas', etiqueta: 'ISM manufacturas, solo si falla la descarga' },
    { clave: 'servicios', etiqueta: 'ISM servicios, solo si falla la descarga' },
  ],
  empleo: [{ clave: 'nfpConsenso', etiqueta: 'Consenso NFP (miles de empleos), solo si falla la descarga' }],
});

export const NOMBRES_COLOR = Object.freeze({ verde: 'Verde', ambar: 'Ámbar', rojo: 'Rojo', gris: 'Gris' });
