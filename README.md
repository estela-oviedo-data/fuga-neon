# Fuga Neón 🌴🚓

![Tests](https://github.com/estela-oviedo-data/fuga-neon/actions/workflows/tests.yml/badge.svg)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black&style=for-the-badge)
![Canvas](https://img.shields.io/badge/Canvas_2D-FF2E88?style=for-the-badge)
![Node.js test](https://img.shields.io/badge/tests-node%3Atest-339933?logo=nodedotjs&logoColor=white&style=for-the-badge)

Juego arcade de persecuciones con vista desde arriba, ambientado en una **ciudad costera de neón generada al azar**. Recogés bolsas de dinero, la policía te persigue cada vez con más patrulleros, y tenés que llevar el botín a tu garaje antes de que te atrapen.

**🎮 Jugar ahora:** https://estela-oviedo-data.github.io/fuga-neon/

![Persecución en Fuga Neón](images/captura-persecucion.png)

---

## Cómo se juega

| Tecla | Acción |
|---|---|
| <kbd>W</kbd> / <kbd>↑</kbd> | Acelerar |
| <kbd>S</kbd> / <kbd>↓</kbd> / <kbd>Espacio</kbd> | Frenar y reversa |
| <kbd>A</kbd> <kbd>D</kbd> / <kbd>←</kbd> <kbd>→</kbd> | Girar |
| <kbd>Shift</kbd> | Nitro |
| <kbd>P</kbd> / <kbd>Esc</kbd> | Pausa |
| <kbd>R</kbd> | Reintentar |

En celulares aparecen botones táctiles.

**Objetivo:** en 3 minutos, guardar la mayor cantidad de dinero posible en el garaje <kbd>G</kbd>.

- Cada botín <kbd>$</kbd> suma dinero, pero también **calor**: la policía te busca más.
- Las **estrellas (0 a 5)** dependen del calor. Con más estrellas aparecen más patrulleros, y más rápidos.
- Llevar el dinero al garaje lo **guarda** y **baja el calor**.
- Si tu auto queda destruido o te arrestan (quieto y rodeado), **perdés lo que llevabas encima**.
- El calor baja solo si ningún patrullero te tiene a la vista.

> 💡 **Compartí tu ciudad:** cada ciudad sale de una semilla. Con `?ciudad=1234` en la URL, todos juegan exactamente el mismo mapa.

---

## Lo técnico (lo que muestra este proyecto)

| Concepto | Dónde |
|---|---|
| **Generación procedural** con semilla (Mulberry32) y mapas reproducibles | `src/rng.js`, `src/mapa.js` |
| **Pathfinding con campo de flujo (BFS)**: un solo cálculo sirve para todos los patrulleros | `src/policia.js` |
| **Física arcade** con colisión círculo-rectángulo y resolución por ejes (el auto se desliza contra las paredes) | `src/fisica.js` |
| **Arquitectura separada**: la lógica no conoce el navegador, así que se testea con Node.js | `src/juego.js` |
| **Renderizado con Canvas 2D**, cámara que sigue al jugador, minimapa y dibujo solo de lo visible | `src/render.js` |
| **30 tests automáticos** + **integración continua** en Node 18, 20 y 22 | `tests/`, `.github/workflows/` |
| Accesibilidad: foco visible, controles por teclado y respeto por `prefers-reduced-motion` | `assets/css/estilos.css` |

### Arquitectura

```
          entrada.js (teclado / táctil)
                     │  { acelerar, frenar, izquierda, derecha, turbo }
                     ▼
main.js ──► juego.js: actualizar(estado, entrada, dt)    ← lógica pura (testeable)
   │           ├── fisica.js   (auto + colisiones)
   │           ├── policia.js  (estrellas + IA + aparición)
   │           └── mapa.js     (ciudad procedural)
   │
   └─────► render.js: dibujar(ctx, estado)                ← solo lee el estado
```

### Estructura

```
fuga-neon/
├── index.html
├── assets/css/estilos.css
├── src/
│   ├── config.js      # todas las constantes de balance
│   ├── rng.js         # aleatorio con semilla
│   ├── mapa.js        # generación de la ciudad
│   ├── fisica.js      # movimiento y colisiones
│   ├── policia.js     # nivel de búsqueda e IA
│   ├── juego.js       # reglas y estado de la partida
│   ├── render.js      # dibujo en canvas
│   ├── entrada.js     # controles
│   └── main.js        # bucle principal
├── tests/             # 30 tests con node:test
├── docs/              # diseño del juego y decisiones técnicas
├── images/            # capturas
├── version_history/   # historial de cambios
└── .github/workflows/tests.yml
```

---

## Ejecutar y testear

Necesitás **Node.js 18 o superior**. El juego no tiene dependencias.

```bash
# Tests
npm test

# Jugar en local (los módulos ES necesitan un servidor, no alcanza con doble clic)
npm start          # abre en http://localhost:8080
```

También podés usar la extensión **Live Server** de VS Code sobre `index.html`.

---

## Capturas

| Menú | Fin de partida | Celular |
|---|---|---|
| ![Menú](images/captura-menu.png) | ![Fin](images/captura-fin.png) | ![Celular](images/captura-movil.png) |

## Próximas mejoras

- [ ] Sonido con Web Audio API (sirenas que se acercan)
- [ ] Tráfico civil con IA simple
- [ ] Tabla de récords por ciudad
- [ ] Modo noche con luces dinámicas

## Autora

**Estela Oviedo Cortez**: desarrolladora Full Stack en formación.
[LinkedIn](https://www.linkedin.com/in/estela-oviedo-cortez-796303228) · [GitHub](https://github.com/estela-oviedo-data) · [Portfolio](https://estela-oviedo-data.github.io/portfolio-neon/)

## Licencia

Código bajo licencia MIT. Ver [LICENSE](LICENSE).

> Proyecto original inspirado en el género de los juegos de mundo abierto y persecuciones. No usa nombres, personajes, lugares ni recursos de ninguna franquicia comercial.
