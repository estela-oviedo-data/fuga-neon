/**
 * Reglas del juego: estado de la partida y su actualización.
 *
 * Este módulo NO toca el navegador (ni canvas, ni teclado, ni DOM).
 * Recibe una "entrada" y un dt, y devuelve el nuevo estado.
 * Gracias a eso, toda la lógica se puede testear con Node.js.
 *
 * Bucle de juego:
 *   recoger botín (+dinero, +calor) → la policía te busca (estrellas)
 *   → llevar el dinero al garaje para guardarlo (baja el calor)
 *   → si te destruyen o te arrestan, perdés lo que llevabas encima.
 */
import { TAM_TILE, PARTIDA, CALOR, POLICIA, POLICIAS_POR_ESTRELLA } from "./config.js";
import { crearRng, entero, elegir } from "./rng.js";
import { generarMapa, casillerosDeCalle } from "./mapa.js";
import { actualizarAuto } from "./fisica.js";
import { estrellasPorCalor, campoDeFlujo, moverPolicia, puntoDeAparicion } from "./policia.js";

const centro = (tile) => (tile + 0.5) * TAM_TILE;
const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function crearJuego(semilla = 1) {
  const mapa = generarMapa(semilla);
  const estado = {
    semilla,
    mapa,
    rng: crearRng(semilla ^ 0x9e3779b9),
    calles: casillerosDeCalle(mapa),
    fase: "jugando",            // "jugando" | "fin"
    motivoFin: null,            // "tiempo" | "destruido" | "arrestado"
    tiempo: PARTIDA.DURACION,
    jugador: {
      x: centro(mapa.inicio.x) + TAM_TILE / 2,
      y: centro(mapa.inicio.y) + TAM_TILE / 2,
      angulo: 0, vel: 0, nitro: 100, salud: PARTIDA.SALUD
    },
    garaje: { x: centro(mapa.garaje.x), y: centro(mapa.garaje.y) },
    policias: [],
    botines: [],
    dineroEncima: 0,
    banco: 0,
    calor: 0,
    estrellas: 0,
    campo: null,
    recalcularCampoEn: 0,
    proximaAparicion: 0,
    segundosAcorralado: 0,
    enfriamientoChoque: 0,
    mensajes: [],
    estadisticas: { botines: 0, entregas: 0, choques: 0 }
  };
  for (let i = 0; i < PARTIDA.BOTINES; i++) estado.botines.push(nuevoBotin(estado));
  return estado;
}

function nuevoBotin(estado) {
  let c;
  for (let i = 0; i < 40; i++) {
    c = elegir(estado.rng, estado.calles);
    const lejos = Math.hypot(centro(c.x) - estado.jugador.x, centro(c.y) - estado.jugador.y) > 6 * TAM_TILE;
    if (lejos) break;
  }
  return { x: centro(c.x), y: centro(c.y), valor: entero(estado.rng, 5, 15) * 100 };
}

export function avisar(estado, texto, tipo = "info") {
  estado.mensajes.push({ texto, tipo, vida: 2.2 });
  if (estado.mensajes.length > 4) estado.mensajes.shift();
}

function terminar(estado, motivo) {
  estado.fase = "fin";
  estado.motivoFin = motivo;
  if (motivo !== "tiempo") estado.dineroEncima = 0; // si te atrapan, perdés lo que llevabas
}

/** Puntaje final: solo cuenta el dinero guardado en el garaje. */
export function puntajeFinal(estado) {
  return estado.banco;
}

/**
 * Avanza la partida dt segundos.
 * @param {object} estado
 * @param {{acelerar?:boolean,frenar?:boolean,izquierda?:boolean,derecha?:boolean,turbo?:boolean}} entrada
 * @param {number} dt segundos desde el último cuadro
 */
export function actualizar(estado, entrada, dt) {
  if (estado.fase !== "jugando") return estado;
  dt = Math.min(dt, 0.05); // si la pestaña se congeló, evitamos saltos enormes

  const { jugador, mapa } = estado;

  // 1. Tiempo
  estado.tiempo -= dt;
  if (estado.tiempo <= 0) {
    estado.tiempo = 0;
    terminar(estado, "tiempo");
    return estado;
  }

  // 2. Auto del jugador
  estado.enfriamientoChoque = Math.max(0, estado.enfriamientoChoque - dt);
  const impacto = actualizarAuto(jugador, entrada, dt, mapa);
  if (impacto > PARTIDA.CHOQUE_MINIMO && estado.enfriamientoChoque === 0) {
    jugador.salud -= (impacto - PARTIDA.CHOQUE_MINIMO) * PARTIDA.DANO_POR_CHOQUE;
    estado.enfriamientoChoque = 0.4;
    estado.estadisticas.choques++;
    avisar(estado, "¡Choque!", "peligro");
  }

  // 3. Botines
  estado.botines.forEach((botin, i) => {
    if (distancia(jugador, botin) < PARTIDA.DIST_RECOGER) {
      estado.dineroEncima += botin.valor;
      estado.calor = Math.min(CALOR.MAX, estado.calor + CALOR.POR_BOTIN);
      estado.estadisticas.botines++;
      avisar(estado, `+$${botin.valor}`, "dinero");
      estado.botines[i] = nuevoBotin(estado);
    }
  });

  // 4. Garaje: guardar el dinero
  if (estado.dineroEncima > 0 && distancia(jugador, estado.garaje) < PARTIDA.DIST_GARAJE) {
    estado.banco += estado.dineroEncima;
    avisar(estado, `Guardaste $${estado.dineroEncima}`, "exito");
    estado.dineroEncima = 0;
    estado.calor = Math.max(0, estado.calor - CALOR.BAJA_EN_GARAJE);
    estado.estadisticas.entregas++;
  }

  // 5. Policía: cuántos patrulleros corresponden
  estado.estrellas = estrellasPorCalor(estado.calor);
  const objetivo = POLICIAS_POR_ESTRELLA[estado.estrellas];
  estado.proximaAparicion -= dt;
  if (estado.policias.length < objetivo && estado.proximaAparicion <= 0) {
    const p = puntoDeAparicion(estado.rng, estado.calles, jugador);
    estado.policias.push({ x: p.x, y: p.y, angulo: 0 });
    estado.proximaAparicion = POLICIA.SEG_ENTRE_APARICIONES;
  } else if (estado.policias.length > objetivo) {
    // Se retira el más lejano
    estado.policias.sort((a, b) => distancia(a, jugador) - distancia(b, jugador));
    estado.policias.pop();
  }

  // 6. IA: recalcular el campo de flujo cada 0,4 s (no hace falta cada cuadro)
  estado.recalcularCampoEn -= dt;
  if (!estado.campo || estado.recalcularCampoEn <= 0) {
    estado.campo = campoDeFlujo(mapa, Math.floor(jugador.x / TAM_TILE), Math.floor(jugador.y / TAM_TILE));
    estado.recalcularCampoEn = 0.4;
  }

  let tocando = 0;
  let teVen = false;
  for (const poli of estado.policias) {
    moverPolicia(poli, estado.campo, mapa, jugador, estado.estrellas, dt);
    const d = distancia(poli, jugador);
    if (d < POLICIA.DIST_CONTACTO) tocando++;
    if (d < POLICIA.VISION_TILES * TAM_TILE * 2) teVen = true;
  }

  // 7. Daño por contacto y arresto
  if (tocando > 0) jugador.salud -= POLICIA.DANO_POR_SEG * tocando * dt;
  const quieto = Math.abs(jugador.vel) < PARTIDA.VEL_QUIETO;
  estado.segundosAcorralado = tocando > 0 && quieto ? estado.segundosAcorralado + dt : 0;

  // 8. El calor baja si ningún patrullero te tiene a la vista
  if (!teVen) estado.calor = Math.max(0, estado.calor - CALOR.ENFRIAMIENTO * dt);

  // 9. Mensajes en pantalla
  estado.mensajes.forEach((m) => (m.vida -= dt));
  estado.mensajes = estado.mensajes.filter((m) => m.vida > 0);

  // 10. Fin de partida
  if (jugador.salud <= 0) {
    jugador.salud = 0;
    terminar(estado, "destruido");
  } else if (estado.segundosAcorralado >= PARTIDA.SEG_PARA_ARRESTO) {
    terminar(estado, "arrestado");
  }
  return estado;
}
