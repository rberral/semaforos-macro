// Prepara la carpeta _site con lo que publica GitHub Pages.
// Los adaptadores y el recolector solo se usan en Node, así que no se publican.
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';

const SALIDA = '_site';
const EXCLUIDOS = ['src/adapters', 'src/controllers/recolector.js'];

rmSync(SALIDA, { recursive: true, force: true });
mkdirSync(SALIDA);

cpSync('index.html', `${SALIDA}/index.html`);
cpSync('web', `${SALIDA}/web`, { recursive: true });
cpSync('config', `${SALIDA}/config`, { recursive: true });
cpSync('src', `${SALIDA}/src`, {
  recursive: true,
  filter: (origen) => !EXCLUIDOS.some((excluido) => origen.replaceAll('\\', '/').endsWith(excluido)),
});

if (!existsSync('data/data.json')) {
  console.error('Falta data/data.json: ejecuta antes "npm run recolectar"');
  process.exit(1);
}
cpSync('data', `${SALIDA}/data`, { recursive: true });
console.info(`Sitio preparado en ${SALIDA}/`);
