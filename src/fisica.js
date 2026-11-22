/**
 * Física arcade del auto y detección de colisiones contra el mapa.
 *
 * Modelo simple pero con buena sensación de manejo:
 *  - La velocidad es un número (positiva hacia adelante, negativa en reversa).
 *  - El giro depende de la velocidad: un auto quieto no puede girar.
 *  - El movimiento se resuelve por ejes (primero X, después Y): si choca en un eje
 *    puede seguir deslizándose en el otro, como cuando rozás una pared.
 */
import { TAM_TILE, AUTO } from "./config.js";
import { esTransitable, tileEn, TILE } from "./mapa.js";

export const limitar = (v, min, max) => Math.max(min, Math.min(max, v));

/** ¿Un círculo de radio r en (x, y) se superpone con algún casillero no transitable? */
export function colisiona(mapa, x, y, r) {
  const x0 = Math.floor((x - r) / TAM_TILE);
  const x1 = Math.floor((x + r) / TAM_TILE);
  const y0 = Math.floor((y - r) / TAM_TILE);
  const y1 = Math.floor((y + r) / TAM_TILE);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (esTransitable(mapa, tx, ty)) continue;
      // Punto del rectángulo del casillero más cercano al centro del círculo
      const cx = limitar(x, tx * TAM_TILE, (tx + 1) * TAM_TILE);
      const cy = limitar(y, ty * TAM_TILE, (ty + 1) * TAM_TILE);
      if ((x - cx) ** 2 + (y - cy) ** 2 < r * r) return true;
    }
  }
  return false;
}

export function superficieBajo(mapa, x, y) {
  return tileEn(mapa, Math.floor(x / TAM_TILE), Math.floor(y / TAM_TILE));
}

/**
 * Mueve un cuerpo circular intentando primero en X y después en Y.
 * @returns {boolean} true si chocó en algún eje
 */
export function moverConColision(mapa, cuerpo, dx, dy, radio) {
  let choco = false;
  if (!colisiona(mapa, cuerpo.x + dx, cuerpo.y, radio)) cuerpo.x += dx;
  else choco = true;
  if (!colisiona(mapa, cuerpo.x, cuerpo.y + dy, radio)) cuerpo.y += dy;
  else choco = true;
  return choco;
}

/**
 * Avanza la simulación del auto del jugador durante dt segundos.
 * @param {{x:number,y:number,angulo:number,vel:number,nitro:number}} auto (se modifica)
 * @param {{acelerar?:boolean,frenar?:boolean,izquierda?:boolean,derecha?:boolean,turbo?:boolean}} entrada
 * @returns {number} velocidad del impacto si chocó (0 si no chocó)
 */
export function actualizarAuto(auto, entrada, dt, mapa) {
  const turbo = Boolean(entrada.turbo && auto.nitro > 0 && auto.vel > 0);
  const velMax = AUTO.VEL_MAX * (turbo ? AUTO.TURBO_MULT : 1);

  // Acelerar y frenar
  if (entrada.acelerar) auto.vel += AUTO.ACEL * (turbo ? 1.6 : 1) * dt;
  if (entrada.frenar) auto.vel -= (auto.vel > 0 ? AUTO.FRENO : AUTO.ACEL * 0.6) * dt;

  // Fricción: más fuerte fuera del asfalto, y más suave si estás acelerando
  const suelo = superficieBajo(mapa, auto.x, auto.y);
  const friccion = suelo === TILE.PASTO || suelo === TILE.ARENA ? AUTO.FRICCION_SUELO : AUTO.FRICCION;
  const pedal = entrada.acelerar || entrada.frenar;
  auto.vel -= auto.vel * friccion * dt * (pedal ? 0.35 : 1);
  auto.vel = limitar(auto.vel, -AUTO.VEL_REVERSA, velMax);
  if (!pedal && Math.abs(auto.vel) < 3) auto.vel = 0;

  // Giro proporcional a la velocidad (y al revés si vas en reversa)
  const giro = (entrada.derecha ? 1 : 0) - (entrada.izquierda ? 1 : 0);
  const agarre = Math.min(1, Math.abs(auto.vel) / 120) * Math.sign(auto.vel);
  auto.angulo += giro * AUTO.GIRO * agarre * dt;

  // Nitro
  auto.nitro = turbo
    ? Math.max(0, auto.nitro - AUTO.TURBO_GASTO * dt)
    : Math.min(100, auto.nitro + AUTO.TURBO_RECARGA * dt);

  // Movimiento con colisiones
  const dx = Math.cos(auto.angulo) * auto.vel * dt;
  const dy = Math.sin(auto.angulo) * auto.vel * dt;
  if (moverConColision(mapa, auto, dx, dy, AUTO.RADIO)) {
    const impacto = Math.abs(auto.vel);
    auto.vel *= -0.3; // rebote
    return impacto;
  }
  return 0;
}
