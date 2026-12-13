// Arranque de la web: conecta el controlador con el navegador.
import { iniciarPanel } from '../src/controllers/panel.js';
import { crearAlmacen } from '../src/services/almacenamiento.js';

async function cargarDatos() {
  const respuesta = await fetch('data/data.json', { cache: 'no-store' });
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
  const datos = await respuesta.json();
  if (typeof datos?.indicadores !== 'object') throw new Error('formato de datos no válido');
  return datos;
}

function descargarArchivo(nombre, texto) {
  const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  URL.revokeObjectURL(url);
}

// El almacenamiento puede estar bloqueado por el navegador: se tolera y se avisa desde el controlador.
function obtenerStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

iniciarPanel({
  raices: {
    avisos: document.getElementById('avisos'),
    resumen: document.getElementById('resumen'),
    luces: document.getElementById('luces'),
    parametros: document.getElementById('parametros'),
  },
  almacen: crearAlmacen(obtenerStorage()),
  cargarDatos,
  descargarArchivo,
});
