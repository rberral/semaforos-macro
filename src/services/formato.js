// Formato de números al estilo español (coma decimal).

export function numero(valor, decimales = 2) {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return '—';
  return valor.toFixed(decimales).replace('.', ',');
}

export function conSigno(valor, decimales = 1) {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return '—';
  const texto = numero(Math.abs(valor), decimales);
  return valor >= 0 ? `+${texto}` : `-${texto}`;
}

// Parte un texto en trozos { texto } y { url } para poder pintar las direcciones https como enlaces.
// Solo se reconocen https; el punto o la coma final no forman parte de la dirección.
export function partirEnlaces(texto) {
  const trozos = [];
  let resto = 0;
  for (const encontrado of texto.matchAll(/https:\/\/[^\s<>"')]+/g)) {
    const url = encontrado[0].replace(/[.,;:!?]+$/, '');
    if (encontrado.index > resto) trozos.push({ texto: texto.slice(resto, encontrado.index) });
    trozos.push({ url });
    resto = encontrado.index + url.length;
  }
  if (resto < texto.length) trozos.push({ texto: texto.slice(resto) });
  return trozos;
}

// "Semáforo 1", "Semáforos 10, 11a y 11b" o el texto libre del grupo. "luces" es la lista LUCES.
export function describirAfectados(grupo, luces) {
  if (grupo.afecta) return grupo.afecta;
  const numeros = grupo.luces.map((id) => luces.find((l) => l.id === id).numero);
  if (numeros.length === 1) return `Semáforo ${numeros[0]}`;
  return `Semáforos ${numeros.slice(0, -1).join(', ')} y ${numeros[numeros.length - 1]}`;
}
