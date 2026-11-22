import { test } from "node:test";
import assert from "node:assert/strict";
import { crearJuego, actualizar, puntajeFinal } from "../src/juego.js";
import { PARTIDA, CALOR } from "../src/config.js";

const quieto = {};
const paso = 1 / 60;

test("una partida nueva empieza con los valores correctos", () => {
  const e = crearJuego(10);
  assert.equal(e.fase, "jugando");
  assert.equal(e.tiempo, PARTIDA.DURACION);
  assert.equal(e.botines.length, PARTIDA.BOTINES);
  assert.equal(e.jugador.salud, PARTIDA.SALUD);
  assert.equal(e.estrellas, 0);
});

test("recoger un botín suma dinero y calor", () => {
  const e = crearJuego(11);
  const botin = e.botines[0];
  e.jugador.x = botin.x;
  e.jugador.y = botin.y;
  actualizar(e, quieto, paso);
  assert.equal(e.dineroEncima, botin.valor);
  assert.ok(e.calor > CALOR.POR_BOTIN - 1);
  assert.equal(e.estadisticas.botines, 1);
  assert.equal(e.botines.length, PARTIDA.BOTINES, "aparece un botín nuevo");
});

test("llevar el dinero al garaje lo guarda y baja el calor", () => {
  const e = crearJuego(12);
  e.dineroEncima = 1500;
  e.calor = 70;
  e.jugador.x = e.garaje.x;
  e.jugador.y = e.garaje.y;
  actualizar(e, quieto, paso);
  assert.equal(e.banco, 1500);
  assert.equal(e.dineroEncima, 0);
  assert.ok(e.calor <= 70 - CALOR.BAJA_EN_GARAJE + 1);
});

test("con calor aparecen patrulleros", () => {
  const e = crearJuego(13);
  e.calor = 65; // 3 estrellas → 4 patrulleros
  for (let i = 0; i < 60 * 6; i++) actualizar(e, quieto, paso);
  assert.equal(e.estrellas >= 2, true);
  assert.ok(e.policias.length >= 2);
});

test("sin policías a la vista, el calor baja con el tiempo", () => {
  const e = crearJuego(14);
  e.calor = 5;
  for (let i = 0; i < 60 * 3; i++) actualizar(e, quieto, paso);
  assert.equal(e.calor, 0);
});

test("si la salud llega a 0, la partida termina y se pierde el dinero encima", () => {
  const e = crearJuego(15);
  e.dineroEncima = 900;
  e.banco = 2000;
  e.jugador.salud = 0.01;
  e.policias.push({ x: e.jugador.x + 5, y: e.jugador.y, angulo: 0 });
  e.calor = 15;
  actualizar(e, { acelerar: true }, paso);
  assert.equal(e.fase, "fin");
  assert.equal(e.motivoFin, "destruido");
  assert.equal(e.dineroEncima, 0);
  assert.equal(puntajeFinal(e), 2000, "lo guardado se conserva");
});

test("quedarse quieto rodeado por la policía termina en arresto", () => {
  const e = crearJuego(16);
  e.calor = 15;
  e.jugador.salud = 10000; // que no muera antes
  for (let i = 0; i < 60 * 3 && e.fase === "jugando"; i++) {
    e.policias.length = 1;
    e.policias[0] = { x: e.jugador.x + 10, y: e.jugador.y, angulo: 0 };
    actualizar(e, quieto, paso);
  }
  assert.equal(e.motivoFin, "arrestado");
});

test("cuando se acaba el tiempo, se conserva el dinero encima pero el puntaje es lo guardado", () => {
  const e = crearJuego(17);
  e.tiempo = 0.01;
  e.banco = 3000;
  e.dineroEncima = 400;
  actualizar(e, quieto, paso);
  assert.equal(e.motivoFin, "tiempo");
  assert.equal(puntajeFinal(e), 3000);
});

test("una partida terminada no cambia más", () => {
  const e = crearJuego(18);
  e.tiempo = 0.01;
  actualizar(e, quieto, paso);
  const copia = JSON.stringify({ t: e.tiempo, j: e.jugador });
  actualizar(e, { acelerar: true }, paso);
  assert.equal(JSON.stringify({ t: e.tiempo, j: e.jugador }), copia);
});

test("simulación larga sin errores (prueba de humo)", () => {
  const e = crearJuego(19);
  let i = 0;
  while (e.fase === "jugando" && i < 60 * 200) {
    const entrada = { acelerar: true, derecha: i % 240 < 40, izquierda: i % 400 > 360, turbo: i % 600 < 60 };
    actualizar(e, entrada, paso);
    assert.ok(Number.isFinite(e.jugador.x) && Number.isFinite(e.jugador.y));
    i++;
  }
  assert.equal(e.fase, "fin");
});
