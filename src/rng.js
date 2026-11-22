/**
 * Generador de números aleatorios con semilla (algoritmo Mulberry32).
 *
 * ¿Por qué no usar Math.random()? Porque con una semilla el resultado es
 * REPRODUCIBLE: la misma semilla genera siempre la misma ciudad. Eso permite
 * escribir tests y compartir "la ciudad 1234" con otra persona.
 *
 * @param {number} semilla entero cualquiera
 * @returns {() => number} función que devuelve un número en [0, 1)
 */
export function crearRng(semilla) {
  let a = semilla >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Entero aleatorio entre min y max, ambos incluidos. */
export function entero(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Elemento aleatorio de un array. */
export function elegir(rng, lista) {
  return lista[Math.floor(rng() * lista.length)];
}
