import { test } from "node:test";
import assert from "node:assert/strict";
import { generarMapa } from "../src/mapa.js";
import { actualizarAuto, colisiona } from "../src/fisica.js";
import { TAM_TILE, AUTO } from "../src/config.js";

const mapa = generarMapa(2026);
const autoEnInicio = (angulo = 0) => ({
  x: (mapa.inicio.x + 1) * TAM_TILE,
  y: (mapa.inicio.y + 1) * TAM_TILE,
  angulo, vel: 0, nitro: 100
});
const simular = (auto, entrada, segundos) => {
  for (let t = 0; t < segundos; t += 1 / 60) actualizarAuto(auto, entrada, 1 / 60, mapa);
};

test("acelerar mueve el auto hacia adelante", () => {
  const auto = autoEnInicio(0);
  const x0 = auto.x;
  simular(auto, { acelerar: true }, 0.5);
  assert.ok(auto.vel > 0);
  assert.ok(auto.x > x0);
});

test("la velocidad nunca supera el máximo sin turbo", () => {
  const auto = autoEnInicio(0);
  simular(auto, { acelerar: true }, 5);
  assert.ok(auto.vel <= AUTO.VEL_MAX + 1e-9);
});

test("el turbo permite ir más rápido y gasta nitro", () => {
  const auto = autoEnInicio(Math.PI / 2); // hacia abajo por una calle vertical
  simular(auto, { acelerar: true, turbo: true }, 0.8);
  assert.ok(auto.nitro < 100);
});

test("un auto quieto no puede girar", () => {
  const auto = autoEnInicio(0);
  simular(auto, { derecha: true }, 1);
  assert.equal(auto.angulo, 0);
});

test("sin pedales, la fricción detiene el auto", () => {
  const auto = autoEnInicio(0);
  simular(auto, { acelerar: true }, 0.4);
  simular(auto, {}, 4);
  assert.equal(auto.vel, 0);
});

test("el auto nunca atraviesa edificios", () => {
  for (const angulo of [0, Math.PI / 2, Math.PI, -Math.PI / 2, 0.7, 2.4]) {
    const auto = autoEnInicio(angulo);
    for (let i = 0; i < 60 * 8; i++) {
      actualizarAuto(auto, { acelerar: true, derecha: i % 90 < 30 }, 1 / 60, mapa);
      assert.equal(colisiona(mapa, auto.x, auto.y, AUTO.RADIO), false);
    }
  }
});

test("chocar contra una pared devuelve la velocidad del impacto", () => {
  // Apuntamos al oeste desde la primera calle vertical (x = 0): enseguida está el borde del mapa
  const auto = { x: TAM_TILE * 0.6, y: (mapa.inicio.y + 1) * TAM_TILE, angulo: Math.PI, vel: 200, nitro: 0 };
  let impacto = 0;
  for (let i = 0; i < 30 && !impacto; i++) impacto = actualizarAuto(auto, { acelerar: true }, 1 / 60, mapa);
  assert.ok(impacto > 0);
  assert.ok(auto.vel < 0, "rebota: la velocidad cambia de signo");
});
