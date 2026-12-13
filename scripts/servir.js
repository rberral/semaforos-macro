// Servidor estático mínimo para probar la web en local: npm run servir  →  http://localhost:8080 (si el puerto no está libre, usa el siguiente)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';

const PUERTO = Number(process.env.PORT) || 8080;
const RAIZ = resolve('.');
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

const servidor = createServer(async (peticion, respuesta) => {
  const ruta = decodeURIComponent(new URL(peticion.url, 'http://localhost').pathname);
  const archivo = normalize(join(RAIZ, ruta === '/' ? 'index.html' : ruta));
  // Evita salir de la carpeta del proyecto y no sirve ficheros ocultos ni node_modules.
  if (!archivo.startsWith(RAIZ) || /[\\/](\.|node_modules)/.test(archivo.slice(RAIZ.length))) {
    respuesta.writeHead(403).end('Prohibido');
    return;
  }
  try {
    const contenido = await readFile(archivo);
    respuesta.writeHead(200, { 'Content-Type': TIPOS[extname(archivo)] ?? 'application/octet-stream' });
    respuesta.end(contenido);
  } catch {
    respuesta.writeHead(404).end('No encontrado');
  }
});

// En Windows algunos puertos están reservados y dan EACCES; si falla el puerto, se prueba el siguiente.
const INTENTOS_MAXIMOS = 100;

function escuchar(puerto, intento = 1) {
  servidor.once('error', (error) => {
    const reintentable = error.code === 'EACCES' || error.code === 'EADDRINUSE';
    if (!reintentable || intento >= INTENTOS_MAXIMOS) throw error;
    escuchar(puerto + 1, intento + 1);
  });
  servidor.listen(puerto, '127.0.0.1');
}

servidor.on('listening', () => console.info(`Web en http://localhost:${servidor.address().port}`));

escuchar(PUERTO);
