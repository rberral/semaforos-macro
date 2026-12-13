// Textos que explican POR QUÉ cada semáforo tiene su color. Es solo contenido: para cambiar una frase basta editar este fichero.
//
// Estructura: EXPLICACIONES[idDeLaLuz][motivo] = plantilla.
// Las reglas (src/services) dicen qué motivo se cumple y con qué valores; aquí se redacta la frase.
// {nombre} se sustituye por el valor correspondiente (números con coma decimal).

export const EXPLICACIONES = {
  credito: {
    verde:
      'El diferencial de crédito high yield es de {valor} puntos, por debajo de {ambarDesde}. Las empresas más arriesgadas se financian sin pagar una prima elevada: no hay señales de estrés en el crédito.',
    ambar:
      'El diferencial de crédito high yield es de {valor} puntos, entre {ambarDesde} y {rojoDesde}. La prima de riesgo está subiendo: primera señal de cautela en el crédito.',
    rojo: 'El diferencial de crédito high yield es de {valor} puntos, desde {rojoDesde} o más. El mercado exige mucho más por prestar a empresas débiles: señal de estrés financiero y de riesgo de recesión.',
  },
  move: {
    verde:
      'El MOVE está en {valor}, por debajo de {ambarDesde}. La volatilidad esperada de los bonos es baja: el mercado de tipos está tranquilo.',
    ambar:
      'El MOVE está en {valor}, entre {ambarDesde} y {rojoDesde}. La incertidumbre sobre los tipos aumenta: conviene vigilarlo.',
    rojo: 'El MOVE está en {valor}, desde {rojoDesde} o más. La volatilidad de los bonos es alta: hay tensión en el mercado de tipos, que suele contagiarse al resto de activos.',
  },
  bono10: {
    verde:
      'El bono a 10 años rinde un {valor} %, por debajo del {ambarDesde} %. El coste del dinero es moderado y la renta fija no compite con fuerza con la bolsa.',
    ambar:
      'El bono a 10 años rinde un {valor} %, entre el {ambarDesde} % y el {rojoDesde} %. Es una rentabilidad exigente: encarece la financiación y empieza a presionar las valoraciones.',
    rojo: 'El bono a 10 años rinde un {valor} %, desde el {rojoDesde} % o más. Con tipos largos tan altos, la renta fija compite con la bolsa y se encarecen la deuda y las valoraciones.',
  },
  bancos: {
    verde:
      'El BKX cierra en {ultimo}, {distancia} % respecto a su media de {semanas} semanas ({media}), con la media estable o subiendo y sin perder estructura. Los bancos mantienen la tendencia alcista.',
    'ambar-cerca-media':
      'El BKX cierra en {ultimo}, {distancia} % respecto a su media de {semanas} semanas ({media}), dentro del margen de ±{margen} %. No confirma tendencia alcista ni bajista: zona de duda.',
    'ambar-estructura':
      'El BKX está sobre su media de {semanas} semanas, pero su último cierre ({ultimo}) es el más bajo de las últimas {semanasEstructura} semanas: pierde la estructura alcista.',
    'ambar-pendiente':
      'El BKX está sobre su media de {semanas} semanas, pero esa media es más baja que hace {semanasPendiente} semanas: la tendencia de fondo sigue a la baja.',
    'rojo-bajo-media':
      'El BKX cierra en {ultimo}, {distancia} % respecto a su media de {semanas} semanas ({media}), más allá del margen de {margen} %. Los bancos pierden la tendencia, algo que suele anticipar deterioro financiero.',
    'rojo-nivel':
      'El BKX cierra en {ultimo}, por debajo del nivel rojo fijado ({nivelRojo}). Es la pérdida de un soporte clave para los bancos, aunque esté sobre su media.',
  },
  amplitud: {
    verde:
      'El S&P 500 cierra en {ultimo}, {distancia} % respecto a su media de {semanas} semanas ({media}), con la media estable o subiendo. El mercado general mantiene la tendencia alcista.',
    'ambar-cerca-media':
      'El S&P 500 cierra en {ultimo}, {distancia} % respecto a su media de {semanas} semanas ({media}), dentro del margen de ±{margen} %. No confirma tendencia alcista ni bajista: zona de duda.',
    'ambar-estructura':
      'El S&P 500 está sobre su media de {semanas} semanas, pero su último cierre ({ultimo}) es el más bajo de las últimas {semanasEstructura} semanas: pierde la estructura alcista.',
    'ambar-pendiente':
      'El S&P 500 está sobre su media de {semanas} semanas, pero esa media es más baja que hace {semanasPendiente} semanas: la tendencia de fondo sigue a la baja.',
    'rojo-bajo-media':
      'El S&P 500 cierra en {ultimo}, {distancia} % respecto a su media de {semanas} semanas ({media}), más allá del margen de {margen} %. El mercado general ha perdido la tendencia alcista.',
    'rojo-nivel':
      'El S&P 500 cierra en {ultimo}, por debajo del nivel rojo fijado ({nivelRojo}).',
  },
  s5fi: {
    verde:
      'El {valor} % de las empresas del S&P 500 cotiza sobre su media de 50 sesiones (verde desde el {verdeDesde} %). Hay buena participación a corto plazo: la subida no depende de unas pocas empresas.',
    ambar:
      'Solo el {valor} % de las empresas del S&P 500 cotiza sobre su media de 50 sesiones, por debajo del {verdeDesde} %. La participación a corto plazo es débil: la mayoría de las empresas no acompaña.',
    rojo: 'Solo el {valor} % de las empresas del S&P 500 cotiza sobre su media de 50 sesiones, por debajo del nivel de alarma ({rojoPorDebajo} %). Casi nada acompaña: el mercado está muy débil a corto plazo.',
  },
  s5th: {
    verde:
      'El {valor} % de las empresas del S&P 500 cotiza sobre su media de 200 sesiones (verde desde el {verdeDesde} %). La tendencia de fondo del mercado es sana.',
    ambar:
      'Solo el {valor} % de las empresas del S&P 500 cotiza sobre su media de 200 sesiones, por debajo del {verdeDesde} %. La tendencia de largo plazo se está deteriorando.',
    rojo: 'Solo el {valor} % de las empresas del S&P 500 cotiza sobre su media de 200 sesiones, por debajo del nivel de alarma ({rojoPorDebajo} %). La tendencia de largo plazo está dañada.',
  },
  sectores: {
    'lideres-verde':
      'Entre los {numeroLideres} sectores que más suben en {diasRentabilidad} sesiones ({lideres}) hay {defensivos} defensivos. El mercado no se está refugiando.',
    'lideres-ambar':
      'Entre los {numeroLideres} sectores que más suben en {diasRentabilidad} sesiones ({lideres}) hay {defensivos} defensivos (ámbar desde {ambarDefensivos}). Empieza a notarse rotación hacia sectores defensivos.',
    'lideres-rojo':
      'Entre los {numeroLideres} sectores que más suben en {diasRentabilidad} sesiones ({lideres}) hay {defensivos} defensivos (rojo desde {rojoDefensivos}). El dinero se refugia en sectores defensivos: señal de cautela y posible cambio de ciclo.',
    'ratio-verde':
      'El ratio consumo discrecional / consumo básico (XLY/XLP) está {distancia} % respecto a su media y {tendencia}. Se prefieren los sectores cíclicos: hay apetito por el riesgo.',
    'ratio-ambar':
      'El ratio consumo discrecional / consumo básico (XLY/XLP) está {distancia} % respecto a su media y {tendencia}. No confirma ni apetito ni aversión al riesgo.',
    'ratio-rojo':
      'El ratio consumo discrecional / consumo básico (XLY/XLP) está {distancia} % respecto a su media y {tendencia}. Se prefieren los sectores defensivos al consumo cíclico: aversión al riesgo.',
  },
  ocde: {
    verde:
      'El indicador adelantado de la OCDE para el G7 varía {variacion} puntos en {ventana} meses (tolerancia ±{tolerancia}). Mejora: anticipa una economía que se acelera.',
    ambar:
      'El indicador adelantado de la OCDE para el G7 varía {variacion} puntos en {ventana} meses, dentro de la tolerancia (±{tolerancia}). Está estable: sin señal clara de giro del ciclo.',
    rojo: 'El indicador adelantado de la OCDE para el G7 varía {variacion} puntos en {ventana} meses, más allá de la tolerancia (±{tolerancia}). Empeora: anticipa una desaceleración económica.',
  },
  factset: {
    verde:
      'Los beneficios del S&P 500 crecen un {crecimiento} % (verde desde el {verdeDesde} %). Es un crecimiento sano que respalda las cotizaciones.',
    ambar:
      'Los beneficios del S&P 500 crecen un {crecimiento} %, entre el {ambarDesde} % y el {verdeDesde} %. El crecimiento es bajo: las valoraciones pierden respaldo.',
    rojo: 'El crecimiento de los beneficios del S&P 500 es del {crecimiento} %, por debajo del {ambarDesde} %. Los beneficios se contraen y las cotizaciones pierden su sostén.',
  },
  ism: {
    'manufacturas-verde':
      'El ISM de manufacturas está en {valor}, desde {verdeDesde} o más: la industria se expande.',
    'manufacturas-ambar':
      'El ISM de manufacturas está en {valor}, por debajo de {verdeDesde}: la industria se contrae.',
    'servicios-verde': 'El ISM de servicios está en {valor}, desde {verdeDesde} o más: el sector servicios se expande.',
    'servicios-ambar': 'El ISM de servicios está en {valor}, por debajo de {verdeDesde}: el sector servicios se contrae.',
  },
  empleo: {
    'paro-verde':
      'El paro está en el {valor} % ({variacion} puntos en {ventana} meses), por debajo del aviso de +{ambarSube}: el mercado laboral aguanta.',
    'paro-ambar':
      'El paro está en el {valor} % ({variacion} puntos en {ventana} meses), desde +{ambarSube}: primera señal de deterioro del empleo.',
    'paro-rojo':
      'El paro está en el {valor} % ({variacion} puntos en {ventana} meses), desde +{rojoSube}: una subida tan rápida suele aparecer al inicio de las recesiones (regla de Sahm).',
    'nfp-verde':
      'El NFP fue de {real} mil empleos, igual o por encima de los {consenso} mil esperados: el empleo se crea mejor de lo previsto.',
    'nfp-ambar':
      'El NFP fue de {real} mil empleos, por debajo de los {consenso} mil esperados: el empleo es más débil de lo previsto.',
    'nfp-sinconsenso': 'No hay consenso del NFP vigente, así que el color depende solo del paro.',
  },
};

// Frases que no dependen de la luz.
export const EXPLICACIONES_GENERALES = {
  gris: 'No se puede dar un color porque falta información: {texto}.',
  ajustado:
    'El dato es bueno ({colorBruto}), pero con la Fed subiendo tipos un dato fuerte puede ser mala noticia para el mercado (más subidas de tipos), por eso se muestra en ámbar.',
  forzado: 'El color lo ha fijado el usuario a mano; no se calcula a partir de los datos.',
  obsoleto: 'El último dato es del {fecha}, más antiguo que el límite de {dias} días: se considera desactualizado y no cuenta para el ciclo.',
};
