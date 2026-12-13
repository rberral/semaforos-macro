// Cálculos numéricos simples sobre series de valores.

// Media de los últimos n valores. Devuelve null si no hay suficientes.
export function media(valores, n) {
  if (!Number.isInteger(n) || n < 1 || valores.length < n) return null;
  let suma = 0;
  for (let i = valores.length - n; i < valores.length; i++) suma += valores[i];
  return suma / n;
}

// Redondea para evitar errores de coma flotante al comparar contra umbrales (p. ej. 4,4 - 4,1).
export function redondear(valor, decimales = 6) {
  const factor = 10 ** decimales;
  return Math.round(valor * factor) / factor;
}
