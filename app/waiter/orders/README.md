# Waiter Orders (`waiter/orders`)

Lista exclusiva del mozo: compone `OrderListing` con filtros por su nombre y acciones por pedido (editar, cancelar, entregado).

## Overview

| File | Role |
| --- | --- |
| `index.tsx` | Ruta de la lista, guard de mozo y acciones. |
| `[id]/` | Pantalla de edición; documentada en `[id]/README.md`. |

No hay lógica de fetch, filtrado ni polling en esta ruta: todo está en `penapp/components/OrderListing.tsx`.

Parent: [waiter](../README.md)

## Interface

### Route

- `/waiter/orders` — `index.tsx`.
- Ruta hija: `/waiter/orders/[id]/edit` (oculta en el drawer).
- Drawer: `waiter/orders/index` ("Ver pedidos", título `Pedidos (<waiter.name | "Mozos">)`) visible con `show("waiter") && !!waiter && !isClient`. Ver [app](../../README.md).

### Module exports (`index.tsx`)

- `default Orders` — lee `WaiterContext` y `useRouter`, define `getActions` y pasa las props a `OrderListing`.
- `OrderStatusActionButton` — no exportado. Props: `key`, `text`, `order`, `targetStatus`, `onFinishAction`.

### Components consumed

- `OrderListing` con `beforeComponent`, `orderActionsBuilder`, `activeOrderStatuses`, `inactiveOrderStatuses` y `getOrderParams`. No se pasa `additionalMessage` (es exclusivo de la lista del cliente).

### `OrderListing` contract used here

- Query key `["orders", getOrderParams]` → `GET /api/orders/?waiter=<waiter.name>`; `getOrderParams` es `{ waiter: waiter.name }`.
- `ActivityIndicator` hasta que `orders` esté definido; `refetchInterval: 10000` solo mientras `isFocused` (sin polling en blur); `refetchOnMount: "always"`, `refetchOnWindowFocus: "always"`; invalida `["orders"]` al enfocarse. La query no usa `enabled: isFocused`.

### API calls

- `GET /api/orders/?waiter=<name>` vía `OrderListing`.
- `POST /api/orders/<id>/update_status` vía `useApi().updateOrderStatus({ orderId, orderStatus })`, **sin** cabecera `Idempotency-Key`.

## Invariants

- Guard: con `loading === true` se muestra `ActivityIndicator`; si terminó la lectura y no hay `waiter`, `router.replace("/")`. No hay redirect condicionado a `userType`.
- Buckets fijos: activos `["PLACED", "ACCEPTED", "PREPARING", "PREPARED", "PICKED_UP"]`; inactivos (sección "Pasadas") `["REJECTED", "DELIVERED", "CANCELED"]`.
- `PLACED` es "tomado, pago pendiente"; `ACCEPTED` significa que caja verificó el pago. Las acciones de esta lista ocurren sobre pedidos ya aceptados también (editar/entregado).
- "Editar" siempre está disponible y navega a `"/waiter/orders/[id]/edit"` con `params: { id: order.id }`, cerrando el modal. El mozo edita sin restricción de estado en la pantalla de edición.
- "Cancelar" (destino `CANCELED`) solo se ofrece si `order.last_status.status === "PLACED"`, a diferencia de la pantalla de edición, donde el mozo puede cancelar sin esa restricción.
- "Entregado" (destino `DELIVERED`) siempre está disponible.
- Toda mutación de estado llama a `onFinishAction` (`onActionClose`) tanto en éxito como en error: limpia el pedido seleccionado e invalida `["orders"]`. El botón se deshabilita y muestra loading mientras `isPending`.
- La ruta no guarda estado propio; `OrderListing` posee la selección, los filtros y el refresh.

## Side Effects

- HTTP: `GET /api/orders/` (10 s mientras enfocada; ninguno en blur) y `POST /api/orders/<id>/update_status` al presionar una acción.
- Cache: `["orders"]` se invalida dentro de `OrderListing` (foco, botón "Actualizar", pull-to-refresh y cierre de acciones).
- Storage: ninguno.
- Navigation: `router.navigate("/waiter/take_order")` desde "Tomar pedido"; `router.navigate("/waiter/orders/[id]/edit", { id })` desde "Editar"; `router.replace("/")` desde el guard.
- UI feedback: solo el estado de carga de los botones; errores registrados con `console.error`. No hay Snackbar en esta ruta.

## Verification

```bash
cd /Users/facundochaud/projects/penapp
npx tsc --noEmit
```

`npm test` ejecuta `jest --watchAll`, pero no hay test/spec en el repositorio. `npm run lint` tiene errores preexistentes y no se usa aquí.

## Child Contracts

- [Order edit screen (`[id]`)](./%5Bid%5D/README.md) — edición y anulación reutilizando `OrderEditScreen`.
