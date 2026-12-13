// Creación de elementos del DOM. Todo el texto se inserta como nodo de texto (nunca como HTML),
// para que ningún dato externo o importado pueda inyectar código.

import { partirEnlaces } from '../services/formato.js';

export function el(etiqueta, props = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(props)) {
    if (valor === null || valor === undefined || valor === false) continue;
    if (clave === 'clase') nodo.className = valor;
    else if (clave === 'texto') nodo.textContent = valor;
    else if (clave.startsWith('on')) nodo.addEventListener(clave.slice(2).toLowerCase(), valor);
    else nodo.setAttribute(clave, valor === true ? '' : String(valor));
  }
  for (const hijo of hijos.flat()) {
    if (hijo !== null && hijo !== undefined && hijo !== false) nodo.append(hijo);
  }
  return nodo;
}

export function enlaceExterno({ texto, url }) {
  return el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', texto });
}

// Texto con las direcciones https convertidas en enlaces que abren pestaña nueva. Devuelve nodos, nunca HTML.
export function textoConEnlaces(texto) {
  return partirEnlaces(texto).map((trozo) =>
    trozo.url ? enlaceExterno({ texto: trozo.url, url: trozo.url }) : document.createTextNode(trozo.texto),
  );
}

export function vaciar(nodo) {
  nodo.replaceChildren();
}
