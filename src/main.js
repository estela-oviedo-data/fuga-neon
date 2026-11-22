/**
 * Punto de entrada en el navegador: conecta la lógica (juego.js),
 * el dibujo (render.js) y los controles (entrada.js) con el bucle de animación.
 */
import { crearJuego, actualizar, puntajeFinal } from "./juego.js";
import { dibujar, dibujarMinimapa } from "./render.js";
import { crearEntrada } from "./entrada.js";
import { PARTIDA } from "./config.js";

const lienzo = document.getElementById("juego");
const ctx = lienzo.getContext("2d");
const mini = document.getElementById("minimapa");
const ctxMini = mini.getContext("2d");
const $ = (id) => document.getElementById(id);
const entrada = crearEntrada();

let estado = null;
let pausado = false;
let anterior = performance.now();

function leerRecord() {
  try { return Number(localStorage.getItem("fuga-neon-record")) || 0; } catch { return 0; }
}
function guardarRecord(valor) {
  try { localStorage.setItem("fuga-neon-record", String(valor)); } catch { /* sin almacenamiento */ }
}

function ajustarTamano() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  lienzo.width = innerWidth * ratio;
  lienzo.height = innerHeight * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}
addEventListener("resize", ajustarTamano);
ajustarTamano();

function empezar() {
  // Semilla: la de la URL (?ciudad=1234) o una nueva al azar
  const semillaURL = Number(new URLSearchParams(location.search).get("ciudad"));
  const semilla = semillaURL || Math.floor(Math.random() * 1e6);
  estado = crearJuego(semilla);
  pausado = false;
  $("pantallaInicio").hidden = true;
  $("pantallaFin").hidden = true;
  $("ciudad").textContent = semilla;
  lienzo.focus();
}

function finDePartida() {
  const puntaje = puntajeFinal(estado);
  const record = leerRecord();
  if (puntaje > record) guardarRecord(puntaje);
  const titulos = {
    tiempo: "¡Se terminó el tiempo!",
    destruido: "Tu auto quedó destruido",
    arrestado: "Te arrestaron"
  };
  $("finTitulo").textContent = titulos[estado.motivoFin];
  $("finPuntaje").textContent = `$${puntaje.toLocaleString("es")}`;
  $("finRecord").textContent = puntaje > record ? "¡Nuevo récord!" : `Récord: $${record.toLocaleString("es")}`;
  $("finStats").textContent =
    `${estado.estadisticas.botines} botines · ${estado.estadisticas.entregas} entregas · ${estado.estadisticas.choques} choques · ciudad #${estado.semilla}`;
  $("pantallaFin").hidden = false;
  $("reintentar").focus();
}

function actualizarHUD() {
  $("hudDinero").textContent = `$${estado.dineroEncima.toLocaleString("es")}`;
  $("hudBanco").textContent = `$${estado.banco.toLocaleString("es")}`;
  $("hudEstrellas").textContent = "★".repeat(estado.estrellas) + "☆".repeat(5 - estado.estrellas);
  $("hudEstrellas").classList.toggle("buscado", estado.estrellas > 0);
  const seg = Math.ceil(estado.tiempo);
  $("hudTiempo").textContent = `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, "0")}`;
  $("barraSalud").style.width = `${(estado.jugador.salud / PARTIDA.SALUD) * 100}%`;
  $("barraNitro").style.width = `${estado.jugador.nitro}%`;
  $("mensajes").innerHTML = estado.mensajes
    .map((m) => `<li class="${m.tipo}" style="opacity:${Math.min(1, m.vida)}">${m.texto}</li>`)
    .join("");
}

function cuadro(ahora) {
  const dt = (ahora - anterior) / 1000;
  anterior = ahora;
  if (estado) {
    if (!pausado && estado.fase === "jugando") {
      actualizar(estado, entrada, dt);
      if (estado.fase === "fin") finDePartida();
    }
    dibujar(ctx, estado, innerWidth, innerHeight, ahora / 1000);
    dibujarMinimapa(ctxMini, estado, mini.width, mini.height);
    actualizarHUD();
  }
  requestAnimationFrame(cuadro);
}

addEventListener("keydown", (e) => {
  if (!estado) return;
  if ((e.code === "KeyP" || e.code === "Escape") && estado.fase === "jugando") {
    pausado = !pausado;
    $("pantallaPausa").hidden = !pausado;
  }
  if (e.code === "KeyR" && estado.fase === "fin") empezar();
});

$("jugar").addEventListener("click", empezar);
$("reintentar").addEventListener("click", empezar);
$("record").textContent = `$${leerRecord().toLocaleString("es")}`;

// De fondo, detrás del menú, se ve una ciudad de ejemplo
estado = crearJuego(2026);
estado.fase = "menu";

// Acceso de solo lectura para depurar desde la consola del navegador: __fugaNeon.estado
window.__fugaNeon = { get estado() { return estado; } };
requestAnimationFrame(cuadro);
