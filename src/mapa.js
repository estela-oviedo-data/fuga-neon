/**
 * Generación procedural de la ciudad.
 *
 * La ciudad es una grilla de casilleros (tiles). Se construye así:
 *   1. Todo empieza como edificio.
 *   2. Las últimas columnas son playa (arena) y mar (agua).
 *   3. Se trazan calles de 2 casilleros de ancho, verticales y horizontales,
 *      que cruzan toda la ciudad. Por eso cualquier calle conecta con todas las demás.
 *   4. Algunas manzanas se convierten en parques (pasto).
 *   5. Se elige un garaje (el escondite) pegado a una calle.
 */
import { crearRng, entero, elegir } from "./rng.js";

export const TILE = Object.freeze({
  PASTO: 0,
  CALLE: 1,
  EDIFICIO: 2,
  AGUA: 3,
  ARENA: 4,
  GARAJE: 5
});

const TRANSITABLES = new Set([TILE.PASTO, TILE.CALLE, TILE.ARENA, TILE.GARAJE]);
const COLUMNAS_COSTA = 8;     // 2 de arena + 6 de agua
const PROB_PARQUE = 0.18;

/**
 * Posiciones donde empieza cada calle (cada calle ocupa la posición y la siguiente).
 * La primera está en el borde y la última también, así la ciudad queda "cerrada".
 */
export function posicionesDeCalles(rng, largo) {
  const posiciones = [0];
  let p = 0;
  while (true) {
    p += entero(rng, 6, 8);
    if (p > largo - 6) break; // deja al menos una manzana de 2 casilleros antes del borde
    posiciones.push(p);
  }
  posiciones.push(largo - 2);
  return posiciones;
}

/**
 * @param {number} semilla
 * @param {number} ancho en casilleros
 * @param {number} alto en casilleros
 */
export function generarMapa(semilla, ancho = 60, alto = 44) {
  const rng = crearRng(semilla);
  const tierra = ancho - COLUMNAS_COSTA;
  const tiles = Array.from({ length: alto }, () => new Array(ancho).fill(TILE.EDIFICIO));

  // Costa: arena y mar
  for (let y = 0; y < alto; y++) {
    for (let x = tierra; x < ancho; x++) {
      tiles[y][x] = x < tierra + 2 ? TILE.ARENA : TILE.AGUA;
    }
  }

  // Calles
  const xs = posicionesDeCalles(rng, tierra);
  const ys = posicionesDeCalles(rng, alto);
  for (const x of xs) {
    for (let y = 0; y < alto; y++) tiles[y][x] = tiles[y][x + 1] = TILE.CALLE;
  }
  for (const y of ys) {
    for (let x = 0; x < tierra; x++) tiles[y][x] = tiles[y + 1][x] = TILE.CALLE;
  }

  // Manzanas: algunas pasan a ser parques
  const manzanasConEdificios = [];
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < ys.length - 1; j++) {
      const manzana = { x0: xs[i] + 2, x1: xs[i + 1] - 1, y0: ys[j] + 2, y1: ys[j + 1] - 1 };
      if (rng() < PROB_PARQUE) {
        for (let y = manzana.y0; y <= manzana.y1; y++)
          for (let x = manzana.x0; x <= manzana.x1; x++) tiles[y][x] = TILE.PASTO;
      } else {
        manzanasConEdificios.push(manzana);
      }
    }
  }

  // Garaje: la esquina superior izquierda de una manzana con edificios (siempre toca una calle)
  const m = elegir(rng, manzanasConEdificios);
  const garaje = { x: m.x0, y: m.y0 };
  tiles[garaje.y][garaje.x] = TILE.GARAJE;

  // Inicio: el cruce de calles más cercano al centro de la ciudad
  const cerca = (lista, objetivo) => lista.reduce((a, b) => (Math.abs(b - objetivo) < Math.abs(a - objetivo) ? b : a));
  const inicio = { x: cerca(xs, tierra / 2), y: cerca(ys, alto / 2) };

  return { semilla, ancho, alto, tiles, garaje, inicio, callesX: xs, callesY: ys };
}

export function tileEn(mapa, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= mapa.ancho || ty >= mapa.alto) return TILE.EDIFICIO;
  return mapa.tiles[ty][tx];
}

export function esTransitable(mapa, tx, ty) {
  return TRANSITABLES.has(tileEn(mapa, tx, ty));
}

/** Lista de casilleros de calle, para hacer aparecer botines y patrulleros. */
export function casillerosDeCalle(mapa) {
  const lista = [];
  for (let y = 0; y < mapa.alto; y++)
    for (let x = 0; x < mapa.ancho; x++) if (mapa.tiles[y][x] === TILE.CALLE) lista.push({ x, y });
  return lista;
}
