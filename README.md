# Agent Farm Lab

[![Deploy](https://github.com/altaskur/agent-farm-lab/actions/workflows/deploy.yml/badge.svg)](https://github.com/altaskur/agent-farm-lab/actions/workflows/deploy.yml)

Sandbox 3D para experimentar con agentes de IA en un entorno de juego interactivo. Es un juego de granja isométrico en el que puedes plantar, cultivar y vender calabazas... o dejar que un agente lo haga por ti.

**Demo en vivo → [altaskur.github.io/agent-farm-lab](https://altaskur.github.io/agent-farm-lab/)**

---

## Concepto

El juego es completamente jugable con teclado, pero su verdadero propósito es servir de entorno de pruebas para agentes de IA conectados vía WebSocket. Un agente externo (pensado para conectarse mediante un servidor MCP) puede observar el estado del mundo en tiempo real y enviar acciones — moverse, plantar, cosechar, vender — como si fuera un jugador.

El bridge impone las mismas restricciones que tendría un jugador humano: el agente debe estar físicamente cerca de un plot para interactuar con él, igual que tú.

---

## Stack

- **React 19** + **TypeScript**
- **Three.js** vía `@react-three/fiber` y `@react-three/drei`
- **Rapier** (`@react-three/rapier`) para física
- **Zustand** para estado global
- **Tailwind CSS** para el HUD
- **Vite** como bundler

---

## Instalación y desarrollo

```bash
npm install
npm run dev
```

La app arranca en `http://localhost:5173`.

---

## Controles

| Tecla | Acción |
|---|---|
| `WASD` / Flechas | Mover al personaje |
| `Espacio` | Interactuar (plantar / cosechar / abrir tienda) |
| `ESC` | Pausa / Menú |

Acércate al NPC morado para abrir la tienda y vender calabazas.

---

## WebSocket bridge

El juego expone un cliente WebSocket que intenta conectarse a `ws://localhost:3001`. Cuando hay conexión activa, el agente externo puede:

- Recibir el estado del mundo automáticamente cada vez que cambia.
- Enviar comandos de movimiento y acción.

El servidor MCP que implementa el protocolo vive en un repositorio separado. El bridge se activa desde el panel de control visible en la esquina de la pantalla durante el juego.

### Protocolo (mensajes del agente → juego)

| Tipo | Payload | Descripción |
|---|---|---|
| `get_state` | — | Solicita snapshot del estado actual |
| `move` | `{ forward, backward, left, right }` | Movimiento continuo |
| `move_stop` | — | Para el movimiento |
| `move_to` | `{ plotId? \| merchant? \| x?, z? }` | Navegación automática a un destino |
| `plant` | `{ plotId }` | Planta una semilla (requiere proximidad) |
| `harvest` | `{ plotId }` | Cosecha un plot maduro (requiere proximidad) |
| `sell` | `{ amount }` | Vende calabazas al mercader (requiere proximidad) |
| `thought` | `{ text, duration? }` | Muestra un bocadillo de pensamiento sobre el personaje |

### Mensajes del juego → agente

| Tipo | Descripción |
|---|---|
| `state` | Snapshot con `coins`, `pumpkinsOwned`, `plots[]`, `playerPosition`, `marketPrice`, `seedCost`, `marketEvent` |
| `arrived` | Notifica que el agente llegó al destino de `move_to` |

---

## Build y despliegue

```bash
npm run build   # genera dist/
npm run preview # sirve el build en local
```

El despliegue a GitHub Pages es automático en cada push a `main` vía GitHub Actions.
