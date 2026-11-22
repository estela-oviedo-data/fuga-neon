# Documento de diseño: Fuga Neón

## Concepto
Partidas cortas (3 minutos) de riesgo y recompensa: cuanto más dinero llevás encima, más te persigue la policía. La decisión central de cada momento es **"¿agarro un botín más o voy al garaje?"**.

## Bucle de juego
```
Explorar → Recoger botín (+$, +calor) → Más estrellas → Más patrulleros
     ↑                                                       │
     └──── Guardar en el garaje (−calor) ◄── Escapar ◄───────┘
```

## Balance (valores en `src/config.js`)
| Parámetro | Valor | Por qué |
|---|---|---|
| Velocidad del jugador | 340 px/s (490 con nitro) | Más rápido que la policía: escapar siempre es posible si manejás bien |
| Velocidad policial | 225 + 18 por estrella | Con 5 estrellas llega a 315: casi tan rápida como el jugador |
| Patrulleros por estrella | 0, 1, 2, 4, 6, 8 | El salto de 2 a 4 se siente: es la señal de "volvé al garaje" |
| Calor por botín | +25 | 3 botines seguidos = 3 estrellas |
| Enfriamiento | −4/s fuera de la vista | Esconderse funciona, pero lleva tiempo |
| Garaje | −40 de calor | Guardar el dinero es la mejor forma de bajar la presión |
| Arresto | 2,5 s quieto y rodeado | Castiga quedarse trabado, pero deja tiempo para reaccionar |

## Decisiones técnicas

### Generación procedural con semilla
Usamos Mulberry32 en lugar de `Math.random()` para que la misma semilla genere la misma ciudad. Eso permite:
1. **Tests reproducibles:** los tests generan la ciudad 2026 y siempre es igual.
2. **Compartir mapas:** `?ciudad=1234` en la URL.

Las calles cruzan la ciudad de borde a borde, así que **todo está conectado por construcción**. Un test lo verifica con BFS sobre 30 semillas.

### IA policial con campo de flujo
En lugar de calcular un camino A* por patrullero, cada 0,4 s se hace **una sola** búsqueda en anchura (BFS) desde el jugador. Cada patrullero sigue al vecino con menor distancia. El costo no crece con la cantidad de patrulleros: lo mismo da 1 que 8.

A menos de 4 casilleros, el patrullero deja el campo y va en línea recta (se siente más agresivo).

### Colisiones
El auto es un círculo y los edificios son rectángulos. El movimiento se resuelve **por ejes**: si chocás en X, igual podés deslizarte en Y. Así se evita que el auto quede "pegado" a las paredes.

### Separación lógica / presentación
`juego.js` recibe `(estado, entrada, dt)` y no usa `window`, `document` ni `canvas`. Por eso los 30 tests corren en Node.js sin navegador, y por eso la integración continua de GitHub puede ejecutarlos.
