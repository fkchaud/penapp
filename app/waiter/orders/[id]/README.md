# Order Edit (`waiter/orders/[id]`)

Pantalla exclusiva del mozo: carga un pedido, hidrata el formulario compartido y guarda una versión completa o lo anula. El mozo puede editar y cancelar **sin** restricción de estado (a diferencia del cliente).

## Overview

| File | Role |
| --- | --- |
| `edit.tsx` | Ruta dinámica: guard de mozo, callbacks con el rol, Snackbar y navegación. |

La lógica de formulario, queries, mutaciones e idempotencia vive en `components/OrderTaking/OrderEditScreen.tsx`; el estado del formulario en `hooks/useOrderForm.ts` y el remount en `hooks/useFocusRemount.ts`.

Parent: [waiter/orders](../README.md)

## Interface

### Route

- `/waiter/orders/[id]/edit` — segmento `id` leído con `useLocalSearchParams<{ id: string }>()`.
- Registrada en el drawer como `waiter/orders/[id]/edit` con `display: "none"`, título "Editar Pedido" (ver [app](../../../README.md)).

### Module exports (`edit.tsx`)

- `default EditOrder` — único export. No hay `InternalEditOrder`; el componente es la propia ruta.

### Callbacks passed to `OrderEditScreen`

| Prop | Implementación de la ruta |
| --- | --- |
| `orderId`, `queryKey` | `id` y `["order"]` (la query compartida usa `["order", id]`). |
| `loadOrder` | `getOrder(id)`. |
| `saveOrder` | `updateOrder(id, { ...draft, waiter: waiter?.name, user_type }, headers)`. |
| `cancelOrder` | `updateOrderStatus({ orderId: id, orderStatus: "CANCELED" }, headers)` — el mozo cancela por `update_status`, no por `/cancel/`. |
| `canEdit`, `canCancel` | Siempre `true`. |
| `onSaved`, `onCanceled` | Snackbar "Comanda enviada" / "Comanda anulada" y navegación al dismiss. |
| `onNotEditable` | No-op (nunca se dispara para el mozo). |
| `onError` | Snackbar `"Error: <message>"`. |

### React Query keys (en `OrderEditScreen`)

- `["order", id]` → `loadOrder()`; `enabled: !!orderId` (sin `enabled: isFocused`).
- `["foods"]` → `getFoods`; `["drinks"]` → `getDrinks`; `["extras"]` → `getExtras`.

### API calls (vía `useApi`)

- `GET /api/orders/<id>/` (`getOrder`).
- `GET /api/foods/`, `GET /api/drinks/`, `GET /api/extras/`.
- `PUT /api/orders/<id>/` (`updateOrder`) con `Idempotency-Key`.
- `POST /api/orders/<id>/update_status` (`updateOrderStatus`, `{ status: "CANCELED" }`) con `Idempotency-Key`.

### Contexts consumed

- `WaiterContext` — `loading`/`waiter` para el guard y `waiter.name` en `saveOrder`.
- `UserTypeContext` — `user_type` del payload (metadatos, no permisos).
- `AlertContext` — `setAlertMessage` y `setOnDismiss` del Snackbar.

## Invariants

- Guard: con `loading === true`, `ActivityIndicator`; cuando termina y no hay `waiter`, `router.replace("/")`; si no hay `id`, la ruta no renderiza. No hay timeout de 100 ms.
- `useFocusRemount()` renueva la key al enfocarse; `OrderEditScreen` se monta con esa key, por lo que el formulario y las queries se reinician al volver a la pantalla.
- `OrderEditScreen` muestra `ActivityIndicator` mientras cargan order/foods/drinks/extras; el formulario no se renderiza sin pedido.
- La hidratación usa `order.customer_name` para el campo "A nombre de..." (`useOrderForm.hydrateFromOrder`) y el draft enviado incluye `customer_name` (bug corregido). También se restauran mesa, comentario, método de pago y cantidades, prefiriendo el ítem del catálogo por `id`.
- Hay **dos** instancias de `useIdemKey`: `saveIdem` y `cancelIdem`. Cada una regenera su clave justo antes de su propia mutación, de modo que guardar y cancelar no comparten clave de idempotencia.
- "Continuar" se habilita con `totalPrice > 0 && !!customerName`; el botón "Anular" abre `CancelOrderModal` (confirmación reutilizada con la lista del cliente).
- Las mutaciones mantienen el formulario montado; la navegación a `/waiter/orders` ocurre al descartar el Snackbar.
- `ACCEPTED` implica pago ya verificado por caja; aun así el mozo conserva permiso para editar/cancelar en cualquier estado.

## Side Effects

- HTTP: `GET /api/orders/<id>/`, `GET /api/foods/`, `GET /api/drinks/`, `GET /api/extras/`; `PUT /api/orders/<id>/` al guardar; `POST /api/orders/<id>/update_status` al anular.
- Cache: `OrderEditScreen` invalida `["order"]` (y por prefijo `["order", id]`), `["foods"]`, `["drinks"]` y `["extras"]` tras éxito o error. No invalida `["orders"]`: la lista se refresca por foco/polling.
- Storage: ninguno directo en esta ruta.
- Navigation: `router.navigate("/waiter/orders")` instalado en `AlertContext.onDismiss` tras guardar o anular; `router.replace("/")` desde el guard.
- UI feedback: "Comanda enviada", "Comanda anulada" o `"Error: <message>"`; errores también en `console.error`. Los botones reflejan `isPending`.

## Verification

```bash
cd /Users/facundochaud/projects/penapp
npx tsc --noEmit
```

`npm test` ejecuta `jest --watchAll`, pero no hay test/spec en el repositorio. `npm run lint` tiene errores preexistentes y no se usa aquí.

## Child Contracts

Ninguno: es una pantalla terminal. Hermana: [lista de pedidos del mozo](../README.md).
