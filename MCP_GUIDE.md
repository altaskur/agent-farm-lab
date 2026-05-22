# Pumpkin Farm — Guía para agentes MCP

Referencia completa del protocolo WebSocket para controlar el juego desde un agente externo.

---

## 1. Conexión

```
ws://localhost:3001
```

El juego actúa como **cliente** — se conecta a tu servidor cuando el usuario pulsa el botón `🔌` en la esquina inferior derecha de la pantalla. Levanta el servidor antes de que el usuario active el bridge.

- Al conectarse el juego envía automáticamente un snapshot de estado completo.
- A partir de ahí envía un nuevo snapshot cada vez que algo cambia (monedas, plots, mercado…).
- Si la conexión se pierde, el juego reintenta con backoff exponencial: 1 s → 2 s → 4 s → … → 16 s.

---

## 2. Mensajes del juego al agente (Game → MCP)

### `state` — Snapshot del estado

Se envía automáticamente al conectar y tras cada cambio. También en respuesta a `get_state`.

```json
{
  "type": "state",
  "payload": {
    "coins": 150,
    "pumpkinsOwned": 3,
    "playerPosition": { "x": 0.0, "y": 1.0, "z": 0.0 },
    "marketPrice": 25,
    "seedCost": 11,
    "marketEvent": "calm",
    "plots": [
      { "id": "plot-1", "position": [-3, 0.05, -3], "status": "empty",  "plantedAt": null          },
      { "id": "plot-3", "position": [ 3, 0.05, -3], "status": "mature", "plantedAt": 1716000000000 }
    ]
  }
}
```

#### Campos del payload

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `coins` | `number` | Monedas del jugador |
| `pumpkinsOwned` | `number` | Calabazas en inventario |
| `playerPosition` | `{x, y, z}` | Posición del personaje en el mundo |
| `marketPrice` | `number` | Precio de venta por calabaza (rango 8–45) |
| `seedCost` | `number` | Coste de una semilla (rango 10–28) |
| `marketEvent` | `string` | ID del evento de mercado activo |
| `plots` | `PlotData[]` | Estado de los 9 plots |

#### Campos de cada plot

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | `string` | Identificador del plot (`"plot-1"` … `"plot-9"`) |
| `position` | `[x, y, z]` | Posición en el mundo |
| `status` | `string` | Estado actual (ver tabla) |

> **`plantedAt` no se expone.** El agente sabe si un plot está creciendo o listo, pero no cuánto tiempo le queda. Para "ver el temporizador" debe acercarse físicamente al plot, igual que un jugador.

#### Estados de un plot

| `status` | Significado | Acción disponible |
|----------|-------------|-------------------|
| `"empty"` | Parcela vacía | → `plant` |
| `"seeded"` | Semilla plantada, creciendo | esperar push |
| `"sprouting"` | Brote visible, creciendo | esperar push |
| `"mature"` | Lista para cosechar | → `harvest` |

Cuando el estado cambia el juego envía un `state` automáticamente — el agente no necesita preguntar, simplemente reacciona al push.

#### Tiempos de cultivo (referencia)

| Transición | Tiempo |
|------------|--------|
| `empty` → `seeded` | instantáneo al plantar |
| `seeded` → `sprouting` | 2 min |
| `sprouting` → `mature` | 2 min |
| **Total siembra → cosecha** | **4 min** |

#### Eventos de mercado

| `marketEvent` | Efecto en `marketPrice` |
|---------------|------------------------|
| `calm` | Base: 25 |
| `demand` | +5 → ~30 |
| `surplus` | −4 → ~21 |
| `festival` | +12 → ~37 ← **vender aquí** |
| `crisis` | −10 → ~15 ← **no vender** |

El evento cambia cada 6 horas. El precio también baja por presión de oferta al vender mucho seguido, y se recupera +1 cada 3 minutos.

#### Mapa de plots y mercader

```
plot-1 [-3, ·, -3]   plot-2 [0, ·, -3]   plot-3 [3, ·, -3]
plot-4 [-3, ·,  0]   plot-5 [0, ·,  0]   plot-6 [3, ·,  0]
plot-7 [-3, ·,  3]   plot-8 [0, ·,  3]   plot-9 [3, ·,  3]

Mercader: [-8, ·, -8]
```

---

### `arrived` — El personaje llegó al destino

Se envía cuando el personaje alcanza el objetivo de un `move_to` (radio < 1.5 u).

```json
{ "type": "arrived", "payload": { "target": "plot-1" } }
```

`target` es el mismo valor que enviaste en `move_to`: el `plotId`, `"merchant"`, o `"x,z"`.

---

## 3. Comandos del agente al juego (MCP → Game)

Todos los mensajes siguen el formato `{ "type": "...", "payload": { ... } }`.

---

### `move_to` ⭐ — Navegar a un destino

**Comando de movimiento recomendado.** El juego conduce al personaje hasta el destino de forma autónoma (física + animación). Cuando llega envía `arrived`.

```json
{ "type": "move_to", "payload": { "plotId": "plot-1" } }
{ "type": "move_to", "payload": { "merchant": true } }
{ "type": "move_to", "payload": { "x": -3, "z": 0 } }
```

- Radio de llegada: **1.5 unidades**
- El personaje para solo al llegar, no hace falta enviar `move_stop`
- Un nuevo `move_to` cancela el anterior

---

### `move_stop` — Detener movimiento

Cancela cualquier movimiento activo: tanto inputs direccionales como navegación `move_to`.

```json
{ "type": "move_stop" }
```

---

### `move` — Movimiento direccional manual

Activa ejes de movimiento de forma continua. **Uso avanzado** — prefiere `move_to` para navegación normal.

```json
{ "type": "move", "payload": { "forward": true, "right": true, "backward": false, "left": false } }
```

El sistema de ejes es isométrico:
- `forward` → noroeste en pantalla (−X, −Z en mundo)
- `backward` → sureste (+X, +Z)
- `left` → suroeste (−X, +Z)
- `right` → noreste (+X, −Z)

Puedes combinar dos ejes para diagonal. Envía `move_stop` para parar.

---

### `plant` — Plantar semilla

El personaje **debe estar a menos de 2.5 unidades del plot**. Usa `move_to` primero.

```json
{ "type": "plant", "payload": { "plotId": "plot-1" } }
```

| Condición | Si falla… |
|-----------|-----------|
| Distancia al plot ≤ 2.5 u | error "Demasiado lejos", comando ignorado |
| `status === "empty"` | error, comando ignorado |
| `coins >= seedCost` | error, comando ignorado |

Si tiene éxito reproduce la animación de siembra (~900 ms).

---

### `harvest` — Cosechar calabaza

El personaje **debe estar a menos de 2.5 unidades del plot**. Usa `move_to` primero.

```json
{ "type": "harvest", "payload": { "plotId": "plot-3" } }
```

| Condición | Si falla… |
|-----------|-----------|
| Distancia al plot ≤ 2.5 u | error "Demasiado lejos", comando ignorado |
| `status === "mature"` | error, comando ignorado |

Si tiene éxito reproduce la animación de cosecha (~900 ms) y añade 1 calabaza a `pumpkinsOwned`.

---

### `sell` — Vender calabazas

El personaje **debe estar a menos de 2.5 unidades del mercader** (`[-8, 0, -8]`). Usa `move_to { merchant: true }` primero. El juego abre el ShopPanel automáticamente durante 1.5 s.

```json
{ "type": "sell", "payload": { "amount": 5 } }
```

| Condición | Si falla… |
|-----------|-----------|
| Distancia al mercader ≤ 2.5 u | error "Debes acercarte al mercader", ignorado |
| `pumpkinsOwned > 0` | error, ignorado |

- Si `amount > pumpkinsOwned`, vende solo las disponibles
- Ganancias = `amount × marketPrice` antes de aplicar la bajada de precio
- Vender mucho en ventana de 10 min baja `marketPrice` progresivamente

---

### `thought` — Bocadillo de pensamiento

Muestra texto sobre la cabeza del personaje. Úsalo para que el usuario vea qué decide el agente.

```json
{ "type": "thought", "payload": { "text": "Festival activo, vendo todo ahora.", "duration": 4000 } }
```

| Parámetro | Tipo | Por defecto |
|-----------|------|-------------|
| `text` | `string` | requerido |
| `duration` | `number` ms | `5000` |

Cada nuevo `thought` reemplaza al anterior y reinicia el timer.

---

### `get_state` — Pedir estado inmediato

```json
{ "type": "get_state" }
```

El juego responde con un `state` completo de inmediato.

---

## 4. Flujo completo de una sesión

```
[Agente]                              [Juego]

Levantar servidor ws://localhost:3001
                                      Usuario pulsa 🔌
                            ←─────── { type: "state", payload: { ... } }

── Ciclo: analizar → mover → actuar ─────────────────────────────────────────

→ { type: "thought", text: "Analizando..." }

  [Si hay plots maduros]
→ { type: "move_to", plotId: "plot-3" }
                            ←─────── { type: "arrived", target: "plot-3" }
→ { type: "harvest", plotId: "plot-3" }
                            ←─────── { type: "state", pumpkinsOwned: 1, ... }

  [Si hay plots vacíos y monedas]
→ { type: "move_to", plotId: "plot-1" }
                            ←─────── { type: "arrived", target: "plot-1" }
→ { type: "plant", plotId: "plot-1" }
                            ←─────── { type: "state", coins: 139, ... }

  [Si hay calabazas y precio favorable]
→ { type: "move_to", merchant: true }
                            ←─────── { type: "arrived", target: "merchant" }
→ { type: "thought", text: "Vendiendo al precio actual (30)" }
→ { type: "sell", amount: 3 }
                            ←─────── { type: "state", coins: 229, pumpkinsOwned: 0, ... }

  [Esperar maduración ~4 min — el juego hace push automático al cambiar]
                            ←─────── { type: "state", plots: [...mature...] }
  [Repetir ciclo]
```

---

## 5. Ejemplo de servidor mínimo (Node.js)

Servidor event-driven que reacciona a `state` y `arrived`:

```js
import { WebSocketServer } from 'ws';

const wss = new WebSocketServer({ port: 3001 });

wss.on('connection', (ws) => {
  console.log('[Bridge] Juego conectado');

  let navegando = false;
  let colaAcciones = [];

  function send(msg) {
    ws.send(JSON.stringify(msg));
  }

  function ejecutarSiguiente() {
    if (colaAcciones.length === 0) { navegando = false; return; }
    const accion = colaAcciones.shift();
    accion();
  }

  ws.on('message', (data) => {
    const msg = JSON.parse(data.toString());

    if (msg.type === 'arrived') {
      // El personaje llegó — ejecutar la acción pendiente
      ejecutarSiguiente();
    }

    if (msg.type === 'state') {
      const { coins, pumpkinsOwned, plots, marketPrice, seedCost } = msg.payload;

      // Solo planificar si no hay navegación activa
      if (navegando) return;

      colaAcciones = [];
      const maduros = plots.filter(p => p.status === 'mature');
      const vacios  = plots.filter(p => p.status === 'empty');
      let coinsSim  = coins;

      // 1. Cosechar maduros
      for (const plot of maduros) {
        const id = plot.id;
        colaAcciones.push(() => send({ type: 'move_to', payload: { plotId: id } }));
        colaAcciones.push(() => {
          send({ type: 'harvest', payload: { plotId: id } });
          ejecutarSiguiente();
        });
      }

      // 2. Plantar en vacíos
      for (const plot of vacios) {
        if (coinsSim < Math.ceil(seedCost)) break;
        coinsSim -= Math.ceil(seedCost);
        const id = plot.id;
        colaAcciones.push(() => send({ type: 'move_to', payload: { plotId: id } }));
        colaAcciones.push(() => {
          send({ type: 'plant', payload: { plotId: id } });
          ejecutarSiguiente();
        });
      }

      // 3. Vender si precio favorable
      if (pumpkinsOwned > 0 && marketPrice >= 28) {
        colaAcciones.push(() => send({ type: 'move_to', payload: { merchant: true } }));
        colaAcciones.push(() => {
          send({ type: 'thought', payload: { text: `Vendiendo ${pumpkinsOwned} 🎃 a ${marketPrice} c/u` } });
          send({ type: 'sell', payload: { amount: pumpkinsOwned } });
          ejecutarSiguiente();
        });
      }

      if (colaAcciones.length > 0) {
        navegando = true;
        send({ type: 'thought', payload: { text: `Plan: ${maduros.length} cosechar, ${vacios.length} plantar` } });
        ejecutarSiguiente();
      }
    }
  });

  ws.on('close', () => console.log('[Bridge] Juego desconectado'));
});

console.log('[Bridge] Esperando en ws://localhost:3001 ...');
```

---

## 6. Referencia rápida de mensajes

| Dirección | `type` | Descripción |
|-----------|--------|-------------|
| Game → MCP | `state` | Snapshot completo del juego |
| Game → MCP | `arrived` | Personaje llegó al destino de `move_to` |
| MCP → Game | `move_to` | ⭐ Navegar a plot / merchant / coords |
| MCP → Game | `move_stop` | Parar movimiento y cancelar navegación |
| MCP → Game | `move` | Movimiento direccional manual (avanzado) |
| MCP → Game | `plant` | Plantar en un plot vacío |
| MCP → Game | `harvest` | Cosechar un plot maduro |
| MCP → Game | `sell` | Vender N calabazas |
| MCP → Game | `thought` | Mostrar texto en bocadillo |
| MCP → Game | `get_state` | Pedir snapshot inmediato |
