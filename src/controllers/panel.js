// Controlador de la web: carga datos, evalúa las luces y coordina las vistas.
// No contiene reglas de color (están en services) ni crea HTML (está en views).
import { PARAMETROS_POR_DEFECTO } from '../../config/config.js';
import { evaluarLuces } from '../services/evaluador.js';
import { resumirCiclo } from '../services/ciclo.js';
import { validarParametros, validarManual } from '../services/validacion.js';
import { serializar, interpretar } from '../services/almacenamiento.js';
import { el, vaciar } from '../views/dom.js';
import { crearResumen } from '../views/resumen.js';
import { crearTarjeta } from '../views/tarjeta.js';
import { crearPanelParametros } from '../views/parametros.js';

// Dependencias del navegador inyectadas para mantener el controlador simple de probar y sustituir.
export async function iniciarPanel({ raices, almacen, cargarDatos, descargarArchivo, hoy = () => new Date() }) {
  const estado = { ...almacen.cargar(), datos: null, avisos: [], parametrosVisibles: false };

  try {
    estado.datos = await cargarDatos();
  } catch (error) {
    estado.avisos.push(`No se pudieron cargar los datos: ${error.message}`);
  }

  function guardar() {
    if (!almacen.guardar({ parametros: estado.parametros, manual: estado.manual })) {
      estado.avisos.push('No se pudo guardar en el navegador (¿almacenamiento bloqueado?). Los cambios se perderán al cerrar.');
    }
  }

  function guardarManual(luzId, valores) {
    if (valores === null) delete estado.manual[luzId];
    else estado.manual[luzId] = valores;
    const { manual, errores } = validarManual(estado.manual);
    estado.manual = manual;
    estado.avisos = errores;
    guardar();
    pintar();
  }

  function aplicarParametros(entrada) {
    const { parametros, errores } = validarParametros(PARAMETROS_POR_DEFECTO, entrada);
    estado.parametros = parametros;
    estado.avisos = errores;
    guardar();
    pintar();
  }

  function restaurar() {
    almacen.borrar();
    Object.assign(estado, almacen.cargar(), { avisos: [] });
    pintar();
  }

  function importar(texto) {
    const { estado: importado, errores } = interpretar(texto);
    estado.avisos = errores;
    if (importado) {
      Object.assign(estado, importado);
      guardar();
    }
    pintar();
  }

  function exportar() {
    descargarArchivo('semaforos-macro-configuracion.json', serializar(estado));
  }

  function pintar() {
    const ahora = hoy();
    const luces = evaluarLuces({ datos: estado.datos, manual: estado.manual, parametros: estado.parametros, hoy: ahora });
    const ciclo = resumirCiclo(luces, estado.parametros.ciclo);
    const hoyIso = ahora.toISOString().slice(0, 10);

    reemplazar(raices.avisos, estado.avisos.map((texto) => el('p', { clase: 'aviso', role: 'alert', texto })));
    reemplazar(raices.resumen, [crearResumen(ciclo, estado.datos?.generadoEn)]);
    reemplazar(
      raices.luces,
      luces.map((luz) => crearTarjeta(luz, { manual: estado.manual, hoyIso, onGuardarManual: guardarManual })),
    );
    reemplazar(raices.parametros, [
      crearPanelParametros(estado.parametros, {
        visible: estado.parametrosVisibles,
        onCambioVisibilidad: (visible) => {
          estado.parametrosVisibles = visible;
        },
        onAplicar: aplicarParametros,
        onRestaurar: restaurar,
        onExportar: exportar,
        onImportar: importar,
      }),
    ]);
  }

  pintar();
}

function reemplazar(raiz, nodos) {
  vaciar(raiz);
  raiz.append(...nodos);
}
