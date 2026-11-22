import { test } from "node:test";
import assert from "node:assert/strict";
import { crearRng } from "../src/rng.js";
import { generarMapa, esTransitable, casillerosDeCalle, posicionesDeCalles, TILE } from "../src/mapa.js";

test("rng: la misma semilla produce la misma secuencia", () => {
  const a = crearRng(42), b = crearRng(42);
  for (let i = 0; i < 100; i++) assert.equal(a(), b());
});

test("rng: los valores están en [0, 1)", () => {
  const r = crearRng(7);
  for (let i = 0; i < 1000; i++) {
    const v = r();
    assert.ok(v >= 0 && v < 1);
  }
});

test("calles: empiezan y terminan en el borde, con manzanas de al menos 2 casilleros", () => {
  for (let semilla = 1; semilla <= 50; semilla++) {
    const pos = posicionesDeCalles(crearRng(semilla), 52);
    assert.equal(pos[0], 0);
    assert.equal(pos.at(-1), 50);
    for (let i = 1; i < pos.length; i++) assert.ok(pos[i] - pos[i - 1] >= 4, `hueco chico con semilla ${semilla}`);
  }
});

test("mapa: es determinista (misma semilla, misma ciudad)", () => {
  assert.deepEqual(generarMapa(1234).tiles, generarMapa(1234).tiles);
  assert.notDeepEqual(generarMapa(1234).tiles, generarMapa(4321).tiles);
});

test("mapa: el garaje y el inicio son transitables", () => {
  for (let semilla = 1; semilla <= 30; semilla++) {
    const m = generarMapa(semilla);
    assert.equal(m.tiles[m.garaje.y][m.garaje.x], TILE.GARAJE);
    assert.ok(esTransitable(m, m.inicio.x, m.inicio.y));
  }
});

test("mapa: todos los casilleros transitables están conectados (no hay zonas aisladas)", () => {
  for (let semilla = 1; semilla <= 30; semilla++) {
    const m = generarMapa(semilla);
    const visitado = new Set([`${m.inicio.x},${m.inicio.y}`]);
    const cola = [[m.inicio.x, m.inicio.y]];
    while (cola.length) {
      const [x, y] = cola.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const clave = `${x + dx},${y + dy}`;
        if (!visitado.has(clave) && esTransitable(m, x + dx, y + dy)) {
          visitado.add(clave);
          cola.push([x + dx, y + dy]);
        }
      }
    }
    let total = 0;
    for (let y = 0; y < m.alto; y++) for (let x = 0; x < m.ancho; x++) if (esTransitable(m, x, y)) total++;
    assert.equal(visitado.size, total, `zona aislada con semilla ${semilla}`);
  }
});

test("mapa: fuera de los bordes nada es transitable", () => {
  const m = generarMapa(5);
  assert.equal(esTransitable(m, -1, 0), false);
  assert.equal(esTransitable(m, 0, m.alto), false);
});

test("mapa: hay calles, agua y arena", () => {
  const m = generarMapa(9);
  const planos = m.tiles.flat();
  assert.ok(casillerosDeCalle(m).length > 300);
  assert.ok(planos.includes(TILE.AGUA));
  assert.ok(planos.includes(TILE.ARENA));
});
