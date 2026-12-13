// Configuración centralizada del proyecto.
// - PARAMETROS_POR_DEFECTO: valores que el usuario puede cambiar desde la web.
// - El resto (fuentes, símbolos, enlaces, textos) lo cambia solo quien mantiene el repositorio.
// No hay secretos: todas las fuentes son públicas. Si en el futuro hiciera falta una clave,
// se leería aquí desde process.env y nunca llegaría al navegador.

export const VERSION_CONFIG = 1;

export const CLAVE_ALMACEN = 'semaforos-macro:v1';

// Convención: un valor mayor o igual a `ambarDesde` es ámbar y a `rojoDesde` es rojo.
export const PARAMETROS_POR_DEFECTO = {
  credito: { ambarDesde: 3.5, rojoDesde: 4 },
  move: { ambarDesde: 115, rojoDesde: 140 },
  bono10: { ambarDesde: 4, rojoDesde: 5 },
  bancos: {
    semanasMedia: 40, // 40 semanas ≈ 200 sesiones
    margenPct: 3,
    nivelRojo: 150,
    semanasEstructura: 8,
    exigirPendientePositiva: true,
    semanasPendiente: 4,
  },
  amplitud: { semanasMedia: 40, margenPct: 3 },
  s5fi: { verdeDesde: 50, rojoPorDebajo: null },
  s5th: { verdeDesde: 50, rojoPorDebajo: null },
  sectores: {
    modo: 'ambos',
    diasRentabilidad: 21,
    numeroLideres: 3,
    defensivos: ['XLP', 'XLU', 'XLV'],
    rojoDefensivos: 2,
    ambarDefensivos: 1,
    diasMediaRatio: 50,
    margenRatioPct: 1,
    diasPendienteRatio: 10,
  },
  ocde: { ventanaMeses: 2, tolerancia: 0.1 },
  factset: { verdeDesde: 5, ambarDesde: 0 },
  ism: { verdeDesde: 50 },
  paro: { ventanaMeses: 3, ambarSube: 0.3, rojoSube: 0.5 },
  ciclo: { bacheDesde: 1, cambioDesde: 3, pesoRojo: 1, pesoAmbar: 0.5 },
  regimenFed: { regimen: 'subiendo', ajustar: true },
  // Antigüedad máxima (en días) antes de que una luz pase a gris.
  frescuraDias: { diario: 5, empleoMensual: 75, ocde: 90, publicacionMensual: 45, manual: 10 },
};

// Relaciones que deben cumplirse: [rutaMenor, rutaMayor] significa menor <= mayor.
export const RELACIONES_PARAMETROS = [
  ['credito.ambarDesde', 'credito.rojoDesde'],
  ['move.ambarDesde', 'move.rojoDesde'],
  ['bono10.ambarDesde', 'bono10.rojoDesde'],
  ['paro.ambarSube', 'paro.rojoSube'],
  ['ciclo.bacheDesde', 'ciclo.cambioDesde'],
  ['factset.ambarDesde', 'factset.verdeDesde'],
  ['sectores.ambarDefensivos', 'sectores.rojoDefensivos'],
];

// Parámetros numéricos que el usuario puede dejar vacíos (null = regla desactivada).
export const PARAMETROS_NULABLES = ['bancos.nivelRojo', 's5fi.rojoPorDebajo', 's5th.rojoPorDebajo'];

export const OPCIONES_PARAMETROS = {
  'sectores.modo': ['lideres', 'ratio', 'ambos'],
  'regimenFed.regimen': ['subiendo', 'neutral', 'recortando'],
};

// Cada grupo de parámetros: título y a qué semáforos afecta (ids de luces) o un texto si afecta a otra cosa.
export const GRUPOS_PARAMETROS = {
  credito: { nombre: 'Crédito', luces: ['credito'] },
  move: { nombre: 'MOVE', luces: ['move'] },
  bono10: { nombre: 'Bono a 10 años', luces: ['bono10'] },
  bancos: { nombre: 'Bancos', luces: ['bancos'] },
  amplitud: { nombre: 'Amplitud (S&P 500)', luces: ['amplitud'] },
  s5fi: { nombre: 'S5FI', luces: ['s5fi'] },
  s5th: { nombre: 'S5TH', luces: ['s5th'] },
  sectores: { nombre: 'Sectores', luces: ['sectores'] },
  ocde: { nombre: 'OCDE', luces: ['ocde'] },
  factset: { nombre: 'FactSet', luces: ['factset'] },
  ism: { nombre: 'ISM', luces: ['ism'] },
  paro: { nombre: 'Paro', luces: ['empleo'] },
  ciclo: { nombre: 'Estado del ciclo', afecta: 'Resumen del ciclo (usa el color de todos los semáforos)' },
  regimenFed: { nombre: 'Régimen de la Fed', luces: ['factset', 'ism', 'empleo'] },
  frescuraDias: { nombre: 'Frescura de los datos', afecta: 'Todos los semáforos (cada parámetro indica cuáles)' },
};

export const ETIQUETAS_PARAMETROS = {
  'credito.ambarDesde': 'Crédito: ámbar desde (puntos)',
  'credito.rojoDesde': 'Crédito: rojo desde (puntos)',
  'move.ambarDesde': 'MOVE: ámbar desde',
  'move.rojoDesde': 'MOVE: rojo desde',
  'bono10.ambarDesde': 'Bono 10 años: ámbar desde (%)',
  'bono10.rojoDesde': 'Bono 10 años: rojo desde (%)',
  'bancos.semanasMedia': 'Bancos: semanas de la media',
  'bancos.margenPct': 'Bancos: margen "cerca de la media" (%)',
  'bancos.nivelRojo': 'Bancos: nivel rojo absoluto (vacío = sin nivel)',
  'bancos.semanasEstructura': 'Bancos: semanas para la estructura (0 = desactivado)',
  'bancos.exigirPendientePositiva': 'Bancos: exigir pendiente positiva para verde',
  'bancos.semanasPendiente': 'Bancos: semanas para medir la pendiente',
  'amplitud.semanasMedia': 'Amplitud (S&P 500): semanas de la media',
  'amplitud.margenPct': 'Amplitud (S&P 500): margen "cerca de la media" (%)',
  's5fi.verdeDesde': 'S5FI: verde desde (%)',
  's5fi.rojoPorDebajo': 'S5FI: rojo por debajo de (vacío = nunca)',
  's5th.verdeDesde': 'S5TH: verde desde (%)',
  's5th.rojoPorDebajo': 'S5TH: rojo por debajo de (vacío = nunca)',
  'sectores.modo': 'Sectores: modo',
  'sectores.diasRentabilidad': 'Sectores: sesiones de rentabilidad (21 ≈ 1 mes)',
  'sectores.numeroLideres': 'Sectores: número de líderes a mirar',
  'sectores.defensivos': 'Sectores: ETF defensivos (separados por comas)',
  'sectores.rojoDefensivos': 'Sectores: defensivos entre líderes para rojo',
  'sectores.ambarDefensivos': 'Sectores: defensivos entre líderes para ámbar',
  'sectores.diasMediaRatio': 'Sectores: sesiones de la media del ratio XLY/XLP',
  'sectores.margenRatioPct': 'Sectores: margen del ratio (%)',
  'sectores.diasPendienteRatio': 'Sectores: sesiones para la pendiente del ratio',
  'ocde.ventanaMeses': 'OCDE: ventana (meses)',
  'ocde.tolerancia': 'OCDE: tolerancia (puntos)',
  'factset.verdeDesde': 'FactSet: verde desde (% crecimiento)',
  'factset.ambarDesde': 'FactSet: ámbar desde (% crecimiento)',
  'ism.verdeDesde': 'ISM: verde desde',
  'paro.ventanaMeses': 'Paro: ventana (meses)',
  'paro.ambarSube': 'Paro: ámbar si sube (puntos)',
  'paro.rojoSube': 'Paro: rojo si sube (puntos)',
  'ciclo.bacheDesde': 'Ciclo: rojas para "posible bache"',
  'ciclo.cambioDesde': 'Ciclo: rojas para "posible cambio de ciclo"',
  'ciclo.pesoRojo': 'Ciclo: peso de una luz roja (puntuación)',
  'ciclo.pesoAmbar': 'Ciclo: peso de una luz ámbar (puntuación)',
  'regimenFed.regimen': 'Régimen de la Fed (semáforos 10, 11a y 11b)',
  'regimenFed.ajustar': 'Ajustar datos fuertes a ámbar si la Fed sube tipos',
  'frescuraDias.diario': 'Frescura: datos diarios, semáforos 1 a 8 (días)',
  'frescuraDias.empleoMensual': 'Frescura: paro y NFP de FRED, semáforo 11b (días)',
  'frescuraDias.ocde': 'Frescura: OCDE, semáforo 9 (días)',
  'frescuraDias.publicacionMensual': 'Frescura: ISM (11a) y consenso NFP (11b) automáticos (días)',
  'frescuraDias.manual': 'Frescura: valores manuales, semáforos 9, 10, 11a y 11b (días)',
};

export const FUENTES = {
  yahooChart: 'https://query1.finance.yahoo.com/v8/finance/chart/',
  fredCsv: 'https://fred.stlouisfed.org/graph/fredgraph.csv?id=',
  // Pendiente de verificar al ejecutar por primera vez: dataset y clave del indicador adelantado (CLI) del G7.
  ocde:
    'https://sdmx.oecd.org/public/rest/data/OECD.SDD.STES,DSD_STES@DF_CLI/G7.M.LI.IX._Z.AA.IX._Z.H?startPeriod=2024-01&format=csvfilewithlabels',
  wikipediaComponentes:
    'https://en.wikipedia.org/w/api.php?action=parse&page=List_of_S%26P_500_companies&prop=text&section=1&format=json&formatversion=2',
  // Páginas de TradingEconomics con la tabla "Calendar" (Actual / Previous / Consensus).
  tradingEconomics: {
    ismManufacturas: 'https://tradingeconomics.com/united-states/business-confidence',
    ismServicios: 'https://tradingeconomics.com/united-states/non-manufacturing-pmi',
    nfp: 'https://tradingeconomics.com/united-states/non-farm-payrolls',
  },
  userAgent: 'Mozilla/5.0 (compatible; semaforos-macro/1.0)',
};

// Nombre del evento en la tabla de TradingEconomics: evita leer filas de otros indicadores.
export const EVENTOS_TE = {
  ismManufacturas: /ISM Manufacturing PMI/i,
  ismServicios: /ISM (Services|Non[- ]Manufacturing) PMI/i,
  nfp: /Non Farm Payrolls/i,
};

export const SIMBOLOS = {
  credito: 'BAMLH0A0HYM2',
  move: '^MOVE',
  bono10: '^TNX',
  bono10Respaldo: 'DGS10',
  // CLI amplitud ajustada del G7 en FRED: respaldo si falla la API de la OCDE.
  ocdeRespaldo: 'G7LOLITOAASTSAM',
  bancos: '^BKX',
  amplitud: '^GSPC',
  sectores: ['XLY', 'XLP', 'XLK', 'XLF', 'XLE', 'XLV', 'XLI', 'XLB', 'XLU', 'XLRE', 'XLC'],
  nfp: 'PAYEMS',
  paro: 'UNRATE',
  subsidios: 'ICSA',
};

// Límites de la recogida de datos (no son umbrales de color).
export const RECOGIDA = {
  semanasHistorico: 156,
  sesionesHistoricoSectores: 260,
  mesesHistorico: 24,
  concurrencia: 8,
  reintentos: 2,
  esperaReintentoMs: 1500,
  minimoComponentesValidos: 0.8,
};

export const ENLACES = {
  credito: [{ texto: 'Gráfico en FRED', url: 'https://fred.stlouisfed.org/series/BAMLH0A0HYM2' }],
  move: [{ texto: 'Gráfico en TradingView', url: 'https://www.tradingview.com/symbols/TVC-MOVE/' }],
  bono10: [{ texto: 'Gráfico en TradingView', url: 'https://www.tradingview.com/symbols/TVC-US10Y/' }],
  bancos: [{ texto: 'Gráfico en TradingView', url: 'https://www.tradingview.com/symbols/NASDAQ-BKX/' }],
  amplitud: [{ texto: 'Gráfico en TradingView', url: 'https://www.tradingview.com/symbols/SPSPX/' }],
  s5fi: [{ texto: 'Gráfico en TradingView', url: 'https://www.tradingview.com/symbols/INDEX-S5FI/' }],
  s5th: [{ texto: 'Gráfico en TradingView', url: 'https://www.tradingview.com/symbols/INDEX-S5TH/' }],
  sectores: [
    { texto: 'Ratio XLY/XLP en TradingView', url: 'https://www.tradingview.com/chart/?symbol=AMEX%3AXLY%2FAMEX%3AXLP' },
    { texto: 'Mapa de Finviz (consulta visual)', url: 'https://finviz.com/map.ashx' },
  ],
  ocde: [
    {
      texto: 'Panel de indicadores de la OCDE',
      url: 'https://www.oecd.org/en/data/dashboards/oecd-short-term-indicators-dashboard.html',
    },
  ],
  factset: [{ texto: 'Earnings Insight (FactSet)', url: 'https://insight.factset.com/topic/earnings' }],
  ism: [
    { texto: 'ISM manufacturas (TradingEconomics)', url: FUENTES.tradingEconomics.ismManufacturas },
    { texto: 'ISM servicios (TradingEconomics)', url: FUENTES.tradingEconomics.ismServicios },
  ],
  empleo: [{ texto: 'NFP y consenso (TradingEconomics)', url: FUENTES.tradingEconomics.nfp }],
};

// Qué se mira en cada semáforo y qué se quiere saber del mercado.
export const DESCRIPCIONES = {
  credito:
    'Mide el sobrecoste que paga la deuda de empresas con peor calificación (high yield) frente al bono del Tesoro. Si se ensancha, el mercado exige más por el riesgo: avisa de estrés financiero antes que la bolsa.',
  move: 'Mide la volatilidad esperada del mercado de bonos del Tesoro. Si se dispara, hay incertidumbre sobre tipos y liquidez, y suele anticipar tensiones en el resto de activos.',
  bono10:
    'Rentabilidad del bono estadounidense a 10 años, referencia del coste del dinero. Con tipos altos la renta fija compite con la bolsa y se encarecen la financiación y las valoraciones.',
  bancos:
    'Tendencia semanal del índice de bancos (BKX). Los bancos reflejan el crédito y la salud financiera: si pierden su media o un nivel clave, suele haber deterioro antes de que lo muestre el índice general.',
  amplitud:
    'Tendencia semanal del S&P 500 frente a su media de 40 semanas. Confirma si el mercado general sigue en tendencia alcista o ha perdido su estructura.',
  s5fi: 'Porcentaje de empresas del S&P 500 por encima de su media de 50 sesiones. Mide la participación a corto plazo: un índice que sube con pocas empresas acompañando es una señal débil.',
  s5th: 'Porcentaje de empresas del S&P 500 por encima de su media de 200 sesiones. Mide la salud de fondo del mercado: si cae, la tendencia de largo plazo se está deteriorando.',
  sectores:
    'Mira qué sectores lideran. Si mandan los defensivos y el consumo básico gana al discrecional, el dinero se protege: señal de cautela y de posible cambio de ciclo.',
  ocde: 'Indicador adelantado de la OCDE para el G7: anticipa el giro de la economía unos meses antes. Importa si sube o baja en la ventana, no su nivel.',
  factset:
    'Crecimiento de los beneficios del S&P 500 ("blended": resultados reales más estimaciones). Los beneficios sostienen las cotizaciones: si dejan de crecer, las valoraciones pierden respaldo.',
  ism: 'Encuestas a directores de compras de manufacturas y servicios de EE. UU. Por encima de 50 la actividad se expande, por debajo se contrae: adelanta la marcha de la economía real.',
  empleo:
    'Pulso del mercado laboral: empleos creados (NFP) frente a lo que esperaban los analistas y variación del paro. Un empleo que se deteriora anticipa menos consumo; uno muy fuerte puede mantener altos los tipos.',
};

export const GUIAS = {
  factset: [
    'Abre el post más reciente "S&P 500 Earnings Season Update", desde https://insight.factset.com/topic/earnings y lee el crecimiento "blended" de beneficios.',
    'Verde: crecimiento sano. Ámbar: bajo. Rojo: negativo.',
  ],
  ism: [
    'Los datos se descargan solos de TradingEconomics (por encima de 50 = expansión). Los valores manuales solo se usan si falla la descarga.',
  ],
  empleo: [
    'El NFP, su consenso y el paro se descargan solos. El consenso manual solo se usa si falla la descarga.',
    'NFP por encima del consenso = verde; por debajo = ámbar.',
  ],
  interpretacion: [
    'Con la Fed subiendo tipos, un dato fuerte puede ser mala noticia para el mercado: la tarjeta muestra el color bruto y el ajustado.',
    'Mira inflación y salarios: si los salarios suben menos que los precios, la fortaleza del empleo es menos fiable.',
    'Calidad del empleo: desempleo ampliado (U-6), tiempo parcial involuntario y revisiones de meses anteriores.',
    'Reacción del mercado: rendimiento del bono a 10 años y expectativas de la Fed tras el dato.',
    'ISM: revisa precios pagados, nuevos pedidos y empleo. Fíjate en la tendencia de 3 meses, no en un dato aislado.',
  ],
};
