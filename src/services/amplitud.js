// Amplitud de mercado: porcentaje de valores por encima de su media (S5FI y S5TH).
import { media } from './medias.js';

// cierresPorSimbolo: { SIMBOLO: [cierres] }. Los valores con menos cierres que `sesiones` no cuentan.
export function porcentajeSobreMedia(cierresPorSimbolo, sesiones) {
  let validos = 0;
  let encima = 0;
  for (const cierres of Object.values(cierresPorSimbolo)) {
    const mediaSimbolo = media(cierres, sesiones);
    if (mediaSimbolo === null) continue;
    validos++;
    if (cierres[cierres.length - 1] > mediaSimbolo) encima++;
  }
  return { valor: validos === 0 ? null : (encima / validos) * 100, validos };
}

// Ejecuta fn sobre cada elemento con un máximo de tareas simultáneas. Los errores no detienen al resto.
export async function mapearConLimite(elementos, limite, fn) {
  const resultados = new Array(elementos.length);
  let siguiente = 0;
  async function trabajador() {
    while (siguiente < elementos.length) {
      const i = siguiente++;
      try {
        resultados[i] = { ok: true, valor: await fn(elementos[i]) };
      } catch (error) {
        resultados[i] = { ok: false, error };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limite, elementos.length) }, trabajador));
  return resultados;
}
