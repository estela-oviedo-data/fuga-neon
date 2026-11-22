/**
 * Teclado y controles táctiles → un objeto "entrada" simple que entiende la lógica del juego.
 */
const TECLAS = {
  ArrowUp: "acelerar", KeyW: "acelerar",
  ArrowDown: "frenar", KeyS: "frenar", Space: "frenar",
  ArrowLeft: "izquierda", KeyA: "izquierda",
  ArrowRight: "derecha", KeyD: "derecha",
  ShiftLeft: "turbo", ShiftRight: "turbo"
};

export function crearEntrada() {
  const entrada = { acelerar: false, frenar: false, izquierda: false, derecha: false, turbo: false };

  addEventListener("keydown", (e) => {
    const accion = TECLAS[e.code];
    if (accion) { entrada[accion] = true; e.preventDefault(); }
  });
  addEventListener("keyup", (e) => {
    const accion = TECLAS[e.code];
    if (accion) entrada[accion] = false;
  });
  // Si la ventana pierde el foco, soltamos todo (evita autos "pegados" acelerando)
  addEventListener("blur", () => Object.keys(entrada).forEach((k) => (entrada[k] = false)));

  // Botones táctiles: <button data-accion="acelerar">
  document.querySelectorAll("[data-accion]").forEach((boton) => {
    const accion = boton.dataset.accion;
    const activar = (valor) => (e) => { e.preventDefault(); entrada[accion] = valor; };
    boton.addEventListener("pointerdown", activar(true));
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => boton.addEventListener(ev, activar(false)));
  });

  return entrada;
}
