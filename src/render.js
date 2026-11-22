/**
 * Dibujo del juego en un <canvas> 2D.
 * Solo lee el estado: nunca lo modifica (separación entre lógica y presentación).
 */
import { TAM_TILE } from "./config.js";
import { TILE } from "./mapa.js";

const COLORES = {
  fondo: "#120626",
  calle: "#2B2547",
  linea: "#5C4F96",
  pasto: "#1E7A57",
  pastoClaro: "#26936A",
  arena: "#F2C78B",
  agua: "#1366C9",
  aguaClara: "#3D8DF0",
  garaje: "#FFE14D",
  techos: ["#FF3D9A", "#24D9F2", "#A35BFF", "#FF8A3D", "#3DF2A0"],
  jugador: "#FF2E88",
  botin: "#3DF2A0"
};

/**
 * Los edificios ocupan bloques de 2x2 casilleros. Cada bloque tiene un color de techo
 * estable (siempre el mismo, sin parpadeos) calculado a partir de su posición.
 */
const grupo = (x, y) => `${x >> 1},${y >> 1}`;
const hash = (x, y) => ((x >> 1) * 73856093) ^ ((y >> 1) * 19349663);
const techoDe = (x, y) => COLORES.techos[Math.abs(hash(x, y)) % COLORES.techos.length];

function dibujarEdificio(ctx, mapa, x, y, px, py) {
  const T = TAM_TILE, borde = 5;
  const mismo = (nx, ny) =>
    ny >= 0 && ny < mapa.alto && nx >= 0 && nx < mapa.ancho &&
    mapa.tiles[ny][nx] === TILE.EDIFICIO && grupo(nx, ny) === grupo(x, y);

  // Base oscura (la "sombra" entre edificios)
  ctx.fillStyle = "#170A2E";
  ctx.fillRect(px, py, T, T);

  // Techo: se extiende hasta el borde del casillero si el vecino es del mismo edificio
  const izq = mismo(x - 1, y) ? 0 : borde, der = mismo(x + 1, y) ? 0 : borde;
  const arr = mismo(x, y - 1) ? 0 : borde, aba = mismo(x, y + 1) ? 0 : borde;
  const color = techoDe(x, y);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(px + izq, py + arr, T - izq - der, T - arr - aba);
  ctx.globalAlpha = 1;

  // Luz en el borde superior del edificio (efecto de volumen)
  if (arr) {
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(px + izq, py + arr, T - izq - der, 2);
  }
  // Detalles en la azotea: equipos de aire y tanques, en algunos bloques
  const h = Math.abs(hash(x, y) >> 3);
  if ((x & 1) === (h & 1) && (y & 1) === ((h >> 1) & 1)) {
    ctx.fillStyle = "rgba(18,6,38,0.45)";
    ctx.fillRect(px + 12, py + 12, 14, 10);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(px + 14, py + 14, 4, 4);
  }
}

export function dibujar(ctx, estado, ancho, alto, tiempoReal) {
  const { mapa, jugador } = estado;
  // Cámara centrada en el jugador, sin salirse del mapa
  const mundoAncho = mapa.ancho * TAM_TILE, mundoAlto = mapa.alto * TAM_TILE;
  const camX = Math.max(0, Math.min(mundoAncho - ancho, jugador.x - ancho / 2));
  const camY = Math.max(0, Math.min(mundoAlto - alto, jugador.y - alto / 2));

  ctx.fillStyle = COLORES.fondo;
  ctx.fillRect(0, 0, ancho, alto);
  ctx.save();
  ctx.translate(-Math.round(camX), -Math.round(camY));

  dibujarTiles(ctx, mapa, camX, camY, ancho, alto, tiempoReal);
  dibujarGaraje(ctx, estado, tiempoReal);
  estado.botines.forEach((b) => dibujarBotin(ctx, b, tiempoReal));
  estado.policias.forEach((p) => dibujarAuto(ctx, p, "#F4F4FF", true, tiempoReal));
  dibujarAuto(ctx, jugador, COLORES.jugador, false, tiempoReal);

  ctx.restore();
}

function dibujarTiles(ctx, mapa, camX, camY, ancho, alto, t) {
  const x0 = Math.max(0, Math.floor(camX / TAM_TILE));
  const y0 = Math.max(0, Math.floor(camY / TAM_TILE));
  const x1 = Math.min(mapa.ancho - 1, Math.ceil((camX + ancho) / TAM_TILE));
  const y1 = Math.min(mapa.alto - 1, Math.ceil((camY + alto) / TAM_TILE));

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const px = x * TAM_TILE, py = y * TAM_TILE, tipo = mapa.tiles[y][x];
      switch (tipo) {
        case TILE.CALLE:
          ctx.fillStyle = COLORES.calle;
          ctx.fillRect(px, py, TAM_TILE, TAM_TILE);
          // Línea discontinua en el centro de cada calle de 2 carriles
          ctx.fillStyle = COLORES.linea;
          if (mapa.callesX.includes(x - 1) && !mapa.callesY.some((cy) => y === cy || y === cy + 1) && y % 2 === 0)
            ctx.fillRect(px - 1, py + 8, 2, 22);
          if (mapa.callesY.includes(y - 1) && !mapa.callesX.some((cx) => x === cx || x === cx + 1) && x % 2 === 0)
            ctx.fillRect(px + 8, py - 1, 22, 2);
          break;
        case TILE.EDIFICIO:
          dibujarEdificio(ctx, mapa, x, y, px, py);
          break;
        case TILE.PASTO:
          ctx.fillStyle = (x + y) % 2 ? COLORES.pasto : COLORES.pastoClaro;
          ctx.fillRect(px, py, TAM_TILE, TAM_TILE);
          // Palmeras vistas desde arriba en algunos casilleros del parque
          if (Math.abs(hash(x * 2 + 1, y * 2)) % 3 === 0) {
            ctx.fillStyle = "#0F4D36";
            ctx.beginPath();
            ctx.arc(px + 20, py + 20, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#3DF2A0";
            ctx.beginPath();
            ctx.arc(px + 17, py + 17, 4, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        case TILE.ARENA:
          ctx.fillStyle = COLORES.arena;
          ctx.fillRect(px, py, TAM_TILE, TAM_TILE);
          break;
        case TILE.AGUA: {
          ctx.fillStyle = COLORES.agua;
          ctx.fillRect(px, py, TAM_TILE, TAM_TILE);
          const ola = Math.sin(t * 2 + x * 0.8 + y * 0.5);
          ctx.fillStyle = COLORES.aguaClara;
          ctx.fillRect(px + 6, py + 18 + ola * 4, 16, 3);
          break;
        }
        case TILE.GARAJE:
          ctx.fillStyle = COLORES.calle;
          ctx.fillRect(px, py, TAM_TILE, TAM_TILE);
          break;
      }
    }
  }
}

function dibujarGaraje(ctx, estado, t) {
  const g = estado.garaje;
  const brillo = 0.55 + Math.sin(t * 4) * 0.25;
  ctx.save();
  ctx.shadowColor = COLORES.garaje;
  ctx.shadowBlur = 22;
  ctx.strokeStyle = `rgba(255,225,77,${brillo + 0.2})`;
  ctx.lineWidth = 4;
  ctx.strokeRect(g.x - 18, g.y - 18, 36, 36);
  ctx.fillStyle = COLORES.garaje;
  ctx.font = "bold 20px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("G", g.x, g.y + 1);
  ctx.restore();
}

function dibujarBotin(ctx, b, t) {
  const escala = 1 + Math.sin(t * 5 + b.x) * 0.12;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(escala, escala);
  ctx.shadowColor = COLORES.botin;
  ctx.shadowBlur = 16;
  ctx.fillStyle = COLORES.botin;
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0B3B2A";
  ctx.font = "bold 14px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("$", 0, 1);
  ctx.restore();
}

function dibujarAuto(ctx, auto, color, esPolicia, t) {
  ctx.save();
  ctx.translate(auto.x, auto.y);
  ctx.rotate(auto.angulo);
  ctx.shadowColor = esPolicia ? (Math.floor(t * 8) % 2 ? "#FF2D55" : "#2D7BFF") : color;
  ctx.shadowBlur = esPolicia ? 18 : 14;
  // Carrocería
  ctx.fillStyle = esPolicia ? "#101018" : color;
  ctx.fillRect(-17, -10, 34, 20);
  if (esPolicia) {
    ctx.fillStyle = "#F4F4FF";
    ctx.fillRect(-6, -10, 12, 20);
    // Sirenas que alternan rojo y azul
    const rojo = Math.floor(t * 8) % 2 === 0;
    ctx.fillStyle = rojo ? "#FF2D55" : "#4A4A60";
    ctx.fillRect(-2, -9, 4, 8);
    ctx.fillStyle = rojo ? "#4A4A60" : "#2D7BFF";
    ctx.fillRect(-2, 1, 4, 8);
  } else {
    ctx.fillStyle = "#2A0A1F";
    ctx.fillRect(2, -7, 8, 14);   // parabrisas
    ctx.fillStyle = "#FFF6B0";
    ctx.fillRect(15, -8, 3, 4);   // faros
    ctx.fillRect(15, 4, 3, 4);
  }
  ctx.restore();
}

/** Minimapa: la ciudad completa en miniatura. */
export function dibujarMinimapa(ctx, estado, ancho, alto) {
  const { mapa } = estado;
  const sx = ancho / mapa.ancho, sy = alto / mapa.alto;
  const colores = {
    [TILE.CALLE]: "#5C4F96", [TILE.EDIFICIO]: "#2A1650", [TILE.PASTO]: "#1E7A57",
    [TILE.ARENA]: "#F2C78B", [TILE.AGUA]: "#1366C9", [TILE.GARAJE]: "#FFE14D"
  };
  for (let y = 0; y < mapa.alto; y++)
    for (let x = 0; x < mapa.ancho; x++) {
      ctx.fillStyle = colores[mapa.tiles[y][x]];
      ctx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy));
    }
  const punto = (obj, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc((obj.x / TAM_TILE) * sx, (obj.y / TAM_TILE) * sy, r, 0, Math.PI * 2);
    ctx.fill();
  };
  punto(estado.garaje, "#FFE14D", 4);
  estado.botines.forEach((b) => punto(b, "#3DF2A0", 2.5));
  estado.policias.forEach((p) => punto(p, "#FF2D55", 3));
  punto(estado.jugador, "#FF2E88", 4);
}
