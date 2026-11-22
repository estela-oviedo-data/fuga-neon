/**
 * Nivel de búsqueda e inteligencia artificial de la policía.
 *
 * La IA usa un "campo de flujo" (flow field): con una búsqueda en anchura (BFS)
 * calculamos, para CADA casillero transitable, a cuántos pasos está del jugador.
 * Así, cualquier patrullero solo tiene que moverse al casillero vecino con menor
 * distancia: no hace falta calcular un camino distinto para cada uno.
 * Es la misma técnica que usan muchos juegos de estrategia con cientos de unidades.
 */
import { TAM_TILE, POLICIA, CALOR } from "./config.js";
import { esTransitable } from "./mapa.js";
import { moverConColision } from "./fisica.js";
import { elegir } from "./rng.js";

const VECINOS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Cantidad de estrellas (0 a 5) según el calor acumulado. */
export function estrellasPorCalor(calor) {
  return CALOR.UMBRALES.filter((umbral) => calor >= umbral).length;
}

/** BFS desde el casillero del jugador. Devuelve las distancias (-1 = inalcanzable). */
export function campoDeFlujo(mapa, origenX, origenY) {
  const dist = new Int32Array(mapa.ancho * mapa.alto).fill(-1);
  if (!esTransitable(mapa, origenX, origenY)) return { dist, ancho: mapa.ancho, alto: mapa.alto };

  const cola = new Int32Array(mapa.ancho * mapa.alto);
  let inicio = 0, fin = 0;
  dist[origenY * mapa.ancho + origenX] = 0;
  cola[fin++] = origenY * mapa.ancho + origenX;

  while (inicio < fin) {
    const actual = cola[inicio++];
    const x = actual % mapa.ancho, y = (actual / mapa.ancho) | 0;
    for (const [vx, vy] of VECINOS) {
      const nx = x + vx, ny = y + vy;
      if (!esTransitable(mapa, nx, ny)) continue;
      const i = ny * mapa.ancho + nx;
      if (dist[i] !== -1) continue;
      dist[i] = dist[actual] + 1;
      cola[fin++] = i;
    }
  }
  return { dist, ancho: mapa.ancho, alto: mapa.alto };
}

export function distanciaEnCampo(campo, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= campo.ancho || ty >= campo.alto) return -1;
  return campo.dist[ty * campo.ancho + tx];
}

/**
 * Mueve un patrullero un paso hacia el jugador.
 * - Cerca: va en línea recta.
 * - Lejos: sigue el campo de flujo por las calles.
 */
export function moverPolicia(poli, campo, mapa, jugador, estrellas, dt) {
  const tx = Math.floor(poli.x / TAM_TILE);
  const ty = Math.floor(poli.y / TAM_TILE);
  let objetivoX = jugador.x;
  let objetivoY = jugador.y;

  const distancia = Math.hypot(jugador.x - poli.x, jugador.y - poli.y);
  const actual = distanciaEnCampo(campo, tx, ty);
  if (distancia > POLICIA.VISION_TILES * TAM_TILE && actual > 0) {
    for (const [vx, vy] of VECINOS) {
      const d = distanciaEnCampo(campo, tx + vx, ty + vy);
      if (d >= 0 && d < actual) {
        objetivoX = (tx + vx + 0.5) * TAM_TILE;
        objetivoY = (ty + vy + 0.5) * TAM_TILE;
        break;
      }
    }
  }

  const angulo = Math.atan2(objetivoY - poli.y, objetivoX - poli.x);
  poli.angulo = angulo;
  const velocidad = POLICIA.VEL_BASE + estrellas * POLICIA.VEL_POR_ESTRELLA;
  const paso = Math.min(velocidad * dt, Math.hypot(objetivoX - poli.x, objetivoY - poli.y));
  const choco = moverConColision(mapa, poli, Math.cos(angulo) * paso, Math.sin(angulo) * paso, POLICIA.RADIO);

  // Si se trabó contra una esquina, lo centramos en su casillero para destrabarlo
  if (choco) {
    poli.x += ((tx + 0.5) * TAM_TILE - poli.x) * 0.2;
    poli.y += ((ty + 0.5) * TAM_TILE - poli.y) * 0.2;
  }
}

/**
 * Elige dónde aparece un patrullero: una calle ni muy cerca ni muy lejos del jugador,
 * para que la persecución llegue rápido pero sin aparecer encima.
 */
export function puntoDeAparicion(rng, casillerosCalle, jugador) {
  const jx = jugador.x / TAM_TILE, jy = jugador.y / TAM_TILE;
  for (let intento = 0; intento < 60; intento++) {
    const c = elegir(rng, casillerosCalle);
    const d = Math.hypot(c.x + 0.5 - jx, c.y + 0.5 - jy);
    if (d >= POLICIA.APARICION_MIN_TILES && d <= POLICIA.APARICION_MAX_TILES) {
      return { x: (c.x + 0.5) * TAM_TILE, y: (c.y + 0.5) * TAM_TILE };
    }
  }
  const c = elegir(rng, casillerosCalle);
  return { x: (c.x + 0.5) * TAM_TILE, y: (c.y + 0.5) * TAM_TILE };
}
