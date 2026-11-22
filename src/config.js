/**
 * Configuración del juego.
 * Todos los "números mágicos" viven acá: así el balance se ajusta en un solo lugar
 * y los tests pueden importar los mismos valores que usa el juego.
 */

/** Tamaño de cada casillero del mapa, en píxeles. */
export const TAM_TILE = 40;

/** Física del auto del jugador. Velocidades en píxeles por segundo. */
export const AUTO = Object.freeze({
  ACEL: 420,
  FRENO: 650,
  VEL_MAX: 340,
  VEL_REVERSA: 130,
  GIRO: 2.9,             // radianes por segundo a plena velocidad
  FRICCION: 1.6,         // sobre asfalto
  FRICCION_SUELO: 3.6,   // sobre pasto o arena (frena más)
  RADIO: 14,
  TURBO_MULT: 1.45,      // multiplica la velocidad máxima con turbo
  TURBO_GASTO: 35,       // nitro por segundo
  TURBO_RECARGA: 8
});

/** Policía. */
export const POLICIA = Object.freeze({
  VEL_BASE: 225,
  VEL_POR_ESTRELLA: 18,
  RADIO: 14,
  DANO_POR_SEG: 28,
  VISION_TILES: 4,       // a esta distancia persigue en línea recta
  DIST_CONTACTO: 30,
  APARICION_MIN_TILES: 10,
  APARICION_MAX_TILES: 18,
  SEG_ENTRE_APARICIONES: 1.2
});

/** "Calor": cuánto te busca la policía. Las estrellas salen de estos umbrales. */
export const CALOR = Object.freeze({
  UMBRALES: [10, 30, 60, 100, 150],  // 1 a 5 estrellas
  POR_BOTIN: 25,
  ENFRIAMIENTO: 4,       // por segundo, si ningún patrullero te ve
  BAJA_EN_GARAJE: 40,
  MAX: 200
});

/** Patrulleros activos según la cantidad de estrellas (índice = estrellas). */
export const POLICIAS_POR_ESTRELLA = Object.freeze([0, 1, 2, 4, 6, 8]);

/** Reglas de la partida. */
export const PARTIDA = Object.freeze({
  DURACION: 180,         // segundos
  BOTINES: 6,            // bolsas de dinero en el mapa al mismo tiempo
  SALUD: 100,
  DIST_RECOGER: 28,
  DIST_GARAJE: 34,
  CHOQUE_MINIMO: 150,    // velocidad de impacto a partir de la cual el auto se daña
  DANO_POR_CHOQUE: 0.08,
  SEG_PARA_ARRESTO: 2.5, // quieto y rodeado durante este tiempo = arrestado
  VEL_QUIETO: 35
});
