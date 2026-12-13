# Semáforos del mercado macro

Web con 12 semáforos (verde, ámbar, rojo o gris) que resumen el estado del ciclo de mercado.

- **0 luces rojas:** ciclo normal.
- **1-2 rojas:** posible bache dentro del ciclo.
- **3 o más rojas:** posible cambio de ciclo.

Es una lectura orientativa, no asesoramiento financiero.

## Cómo funciona

1. Un **GitHub Action** (Node.js) descarga los datos de Yahoo Finance, FRED y la OCDE una vez al día (lunes a viernes, tras el cierre de EE. UU.) y genera `data/data.json` con los **valores en bruto**.
2. El mismo Action publica el sitio en **GitHub Pages**.
3. La web (HTML y JavaScript, sin servidor) lee `data.json` y **calcula los colores en tu navegador** con los umbrales por defecto o con los que hayas cambiado. Cambiar un umbral recalcula los colores al instante.

GitHub Pages no ejecuta Python ni Node: solo sirve ficheros. Por eso la descarga de datos ocurre antes, en el Action.

### Las 12 luces

| # | Luz | Origen | Regla por defecto |
|---|---|---|---|
| 1 | Crédito (diferencial high yield, FRED `BAMLH0A0HYM2`) | Automático | Verde < 3,5 · ámbar 3,5 a < 4 · rojo ≥ 4 |
| 2 | MOVE (`^MOVE`) | Automático | Verde < 115 · ámbar 115 a < 140 · rojo ≥ 140 |
| 3 | Bono a 10 años (`^TNX`, respaldo FRED `DGS10`) | Automático | Verde < 4 % · ámbar 4 a < 5 % · rojo ≥ 5 % |
| 4 | Bancos (`^BKX`, semanal) | Automático | Media de 40 semanas (≈ 200 sesiones) con margen ±3 %; rojo bajo la media o bajo el nivel 150; ámbar si pierde estructura o la media baja |
| 5 | Amplitud: tendencia del S&P 500 (`^GSPC`, semanal) | Automático | Media de 40 semanas con margen ±3 % |
| 6 | S5FI: % del S&P 500 sobre su media de 50 sesiones | Automático (calculado) | Verde ≥ 50 · ámbar < 50 |
| 7 | S5TH: % del S&P 500 sobre su media de 200 sesiones | Automático (calculado) | Verde ≥ 50 · ámbar < 50 |
| 8 | Sectores (11 ETF SPDR) | Automático | Líderes del mes y ratio XLY/XLP; modo "ambos" (el peor color) |
| 9 | Economía: indicador adelantado de la OCDE (G7) | Automático (respaldo manual) | Ventana de 2 meses con tolerancia 0,1 |
| 10 | Beneficios del S&P 500 (FactSet) | **Manual** | Verde ≥ 5 % · ámbar 0 a < 5 % · rojo < 0 % |
| 11a | ISM manufacturas y servicios | Automático desde TradingEconomics (respaldo manual) | Verde ≥ 50 · ámbar < 50 |
| 11b | Empleo: NFP y paro | Paro (FRED) y NFP con su consenso (TradingEconomics) automáticos; respaldo manual del consenso | NFP ≥ consenso verde; paro: ámbar +0,3 y rojo +0,5 puntos en 3 meses |

**Régimen de la Fed:** con la Fed subiendo tipos, un dato fuerte (verde) en las luces 10, 11a y 11b se muestra como ámbar, porque puede implicar más subidas. La tarjeta enseña el color bruto y el ajustado. Se puede desactivar o cambiar el régimen en el panel de parámetros.

**Por qué tiene ese color:** cada tarjeta explica la causa con los valores reales. Las frases están todas en `config/explicaciones.js` (una por luz y motivo, con huecos como `{valor}`); las reglas de `src/services` solo indican qué motivo se cumple. Para cambiar un texto basta editar ese fichero.

**Frescura:** si un dato es más antiguo que el límite configurado, la luz pasa a gris y las grises no cuentan en el ciclo.

### Valores manuales

Solo la luz 10 (FactSet) es siempre manual: se rellena desde su tarjeta ("Introducir valor manual") con su fecha de revisión. El ISM (11a) y el consenso del NFP (11b) se leen solos de la tabla "Calendar" de TradingEconomics; esa página no es una API, así que si cambia su formato o bloquea la descarga, la luz usa el valor manual como respaldo (igual que la OCDE). Si falla solo una de las dos fuentes del ISM, se usa la otra y la tarjeta lo avisa. Los valores manuales se guardan **solo en tu navegador**; se pueden exportar e importar junto con los parámetros.

## Roles y permisos

No hay login ni base de datos: la web es pública y de solo lectura.

| Rol | Puede | No puede |
|---|---|---|
| Visitante | Ver los semáforos; cambiar parámetros y valores manuales en su navegador; exportar e importar su configuración | Modificar datos ni la configuración de otros |
| Administrador (dueño del repositorio) | Cambiar `config/config.js`, el workflow y los secretos; lanzar el Action | Nada fuera de los permisos de GitHub |

Los cambios de configuración quedan auditados en el historial de git. Protege tu cuenta de GitHub con 2FA.

## Estructura

```
config/config.js            única configuración: URLs, símbolos, umbrales por defecto, textos
src/models/                 definición de las 12 luces (solo datos)
src/services/               reglas de color, medias, ciclo, frescura, validación (compartido Node y navegador)
src/adapters/               yahoo, fred, ocde, componentes S&P 500 (solo Node)
src/controllers/            recolector.js (Node) y panel.js (navegador)
src/views/                  tarjetas, resumen, panel de parámetros, formulario manual
scripts/                    recolectar.js, construir-sitio.js, servir.js
web/ e index.html           arranque y estilos de la página
tests/                      pruebas (node --test)
instalar/                   workflow para mover a .github/workflows/ (ver Despliegue)
.github/workflows/          Action programado + despliegue en Pages (tras moverlo)
```

## Instalación y uso en local

Requisitos: Node.js 20 o superior. No hay dependencias que instalar.

```bash
npm test                # pruebas
npm run recolectar      # descarga los datos y crea data/data.json (necesita internet)
npm run servir          # web en http://localhost:8080 (si ese puerto está bloqueado, usa el siguiente; mira el mensaje)
```

## Despliegue en GitHub Pages

0. Crea la carpeta `.github/workflows/` y **mueve** a ella `instalar/actualizar-y-desplegar.yml` (Claude no puede escribir en esa carpeta protegida). Después puedes borrar `instalar/`.
1. Crea el repositorio en GitHub (público: GitHub Pages en cuenta gratuita lo exige) y sube el código a la rama `main`.
2. En **Settings → Pages**, en *Source* elige **GitHub Actions**.
3. En **Settings → Code security**, activa **Secret scanning** (y *Push protection*).
4. Lanza el workflow una vez a mano: pestaña **Actions → Actualizar datos y desplegar → Run workflow**.
5. La web quedará en `https://TU_USUARIO.github.io/NOMBRE_DEL_REPOSITORIO/`.

Notas:

- GitHub **desactiva los workflows programados tras 60 días sin actividad** en el repositorio. Si pasa, entra en Actions y vuelve a activarlo (o haz cualquier commit).
- Si el Action falla, el sitio anterior sigue publicado y los datos viejos pasan a gris por falta de frescura.
- Las acciones de GitHub usadas están fijadas a su versión mayor (`@v4`...). Para mayor seguridad se pueden fijar al hash del commit.

## Variables y secretos

No se necesita ninguno: las fuentes son públicas. Ver `.env.example`.

## Puntos a verificar en la primera ejecución real

El código se ha probado con respuestas simuladas, no con las fuentes reales. Al lanzar `npm run recolectar` comprueba en el log:

- **OCDE:** la URL del indicador adelantado compuesto del G7 está en `config/config.js` (`FUENTES.ocde`) (clave según los filtros que FRED documenta para esa serie; no se ha podido probar desde fuera de GitHub). Si falla, se usa la misma serie de FRED (`G7LOLITOAASTSAM`) y, si también falla, la luz 9 queda en gris y se puede rellenar a mano.
- **FRED `BAMLH0A0HYM2`:** el diferencial de ICE BofA ha tenido restricciones de licencia en FRED. Si falla, la luz 1 queda en gris.
- **Wikipedia (componentes del S&P 500):** si cambia el formato de la tabla, las luces 6 y 7 quedan en gris.
- **Yahoo Finance:** el servicio no es oficial y puede bloquear o cambiar. Los símbolos `^MOVE`, `^BKX` y `^TNX` deben devolver datos.
- **Nivel rojo de bancos (150):** es un valor inicial; ajústalo en el panel según el nivel actual del BKX.
