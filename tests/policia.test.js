import { test } from "node:test";
import assert from "node:assert/strict";
import { generarMapa, casillerosDeCalle } from "../src/mapa.js";
import { estrellasPorCalor, campoDeFlujo, distanciaEnCampo, moverPolicia, puntoDeAparicion } from "../src/policia.js";
import { crearRng } from "../src/rng.js";
import { TAM_TILE, POLICIA } from "../src/config.js";

const mapa = generarMapa(77);

test("estrellas según el calor", () => {
  assert.equal(estrellasPorCalor(0), 0);
  assert.equal(estrellasPorCalor(9.9), 0);
  assert.equal(estrellasPorCalor(10), 1);
  assert.equal(estrellasPorCalor(59), 2);
  assert.equal(estrellasPorCalor(100), 4);
  assert.equal(estrellasPorCalor(999), 5);
});

test("campo de flujo: 0 en el jugador y +1 en cada paso", () => {
  const { x, y } = mapa.inicio;
  const campo = campoDeFlujo(mapa, x, y);
  assert.equal(distanciaEnCampo(campo, x, y), 0);
  assert.equal(distanciaEnCampo(campo, x + 1, y), 1);
  assert.equal(distanciaEnCampo(campo, x, y + 1), 1);
  assert.equal(distanciaEnCampo(campo, x + 1, y + 1), 2);
});

test("campo de flujo: los edificios quedan sin distancia (-1)", () => {
  const campo = campoDeFlujo(mapa, mapa.inicio.x, mapa.inicio.y);
  assert.equal(distanciaEnCampo(campo, mapa.garaje.x + 1, mapa.garaje.y + 1), -1);
});

test("un patrullero lejano llega hasta el jugador siguiendo las calles", () => {
  const calles = casillerosDeCalle(mapa);
  const jugador = { x: (mapa.inicio.x + 1) * TAM_TILE, y: (mapa.inicio.y + 1) * TAM_TILE };
  const campo = campoDeFlujo(mapa, Math.floor(jugador.x / TAM_TILE), Math.floor(jugador.y / TAM_TILE));
  const lejano = calles.reduce((a, b) =>
    Math.hypot(b.x - mapa.inicio.x, b.y - mapa.inicio.y) > Math.hypot(a.x - mapa.inicio.x, a.y - mapa.inicio.y) ? b : a);
  const poli = { x: (lejano.x + 0.5) * TAM_TILE, y: (lejano.y + 0.5) * TAM_TILE, angulo: 0 };

  for (let i = 0; i < 60 * 30; i++) {
    moverPolicia(poli, campo, mapa, jugador, 2, 1 / 60);
    if (Math.hypot(poli.x - jugador.x, poli.y - jugador.y) < POLICIA.DIST_CONTACTO) break;
  }
  assert.ok(Math.hypot(poli.x - jugador.x, poli.y - jugador.y) < POLICIA.DIST_CONTACTO, "el patrullero no llegó en 30 segundos");
});

test("los patrulleros aparecen a una distancia razonable", () => {
  const rng = crearRng(3);
  const calles = casillerosDeCalle(mapa);
  const jugador = { x: (mapa.inicio.x + 1) * TAM_TILE, y: (mapa.inicio.y + 1) * TAM_TILE };
  for (let i = 0; i < 50; i++) {
    const p = puntoDeAparicion(rng, calles, jugador);
    const d = Math.hypot(p.x - jugador.x, p.y - jugador.y) / TAM_TILE;
    assert.ok(d >= POLICIA.APARICION_MIN_TILES - 1 && d <= POLICIA.APARICION_MAX_TILES + 1);
  }
});
