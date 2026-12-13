// Única puerta de salida a la red del recolector. Todos los adaptadores piden aquí.
// fetchFn se inyecta para poder simular respuestas en los tests.

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Reintenta ante errores de red, 429 y 5xx. Los demás 4xx fallan al instante.
export async function pedirTexto(url, { fetchFn = fetch, cabeceras = {}, reintentos = 2, esperaMs = 1500 } = {}) {
  let ultimoError;
  for (let intento = 0; intento <= reintentos; intento++) {
    try {
      const respuesta = await fetchFn(url, { headers: cabeceras });
      if (respuesta.ok) return await respuesta.text();
      ultimoError = new Error(`HTTP ${respuesta.status}`);
      if (respuesta.status !== 429 && respuesta.status < 500) throw ultimoError;
    } catch (error) {
      ultimoError = error;
      if (error.message?.startsWith('HTTP 4') && !error.message.startsWith('HTTP 429')) throw error;
    }
    if (intento < reintentos) await esperar(esperaMs * (intento + 1));
  }
  throw ultimoError;
}
