# Waiter Role (`waiter`)

Rutas exclusivas del mozo: tomar un pedido y consultar/editar los pedidos.

## Overview

| File | Role |
| --- | --- |
| `take_order.tsx` | Ruta de creación; delega todo el formulario a `OrderEntryScreen`. |
| `orders/` | Lista (`index.tsx`) y edición (`[id]/edit.tsx`) de pedidos. |

El mozo se eligió en el inicio y vive en `WaiterContext` (AsyncStorage `waiter_obj`). Las pantallas de pedido usan los componentes compartidos de `penapp/components/OrderTaking/*`, el estado de `hooks/useOrderForm.ts`, el remount de `hooks/useFocusRemount.ts` y el adaptador HTTP `penapp/hooks/useApi`.

Parent: [app](../README.md)

## Interface

### Routes

- `/waiter/take_order` — `take_order.tsx`.
- `/waiter/orders` — `orders/index.tsx`.
- `/waiter/orders/[id]/edit` — `orders/[id]/edit.tsx` (oculto en el drawer).

Drawer: `waiter/take_order` ("Tomar pedido") y `waiter/orders/index` ("Ver pedidos") se muestran con `show("waiter") && !!waiter && !isClient`, donde `show(r) = isManager || actingRole === r` e `isClient = !!clientCtx.client && !auth.user`. Ver [app](../README.md).

### Module exports (`take_order.tsx`)

- `default TakeOrder` — guard, callbacks de rol y render de `OrderEntryScreen` con `key={key}`.
- No hay componente interno exportado ni `buildOrder` local.

### Shared component used

`OrderEntryScreen` props: `initialTable?`, `initialCustomerName?`, `submitOrder`, `onPlaced`, `onError`, `reset`. Internamente usa `useOrderForm`, `useIdemKey`, las queries `["foods"]`/`["drinks"]`/`["extras"]` y `OrderFormView`. La ruta no define queries ni `enabled: isFocused`.

### API calls

- En la ruta: `placeOrder(...)` vía `submitOrder(draft, headers)`; `getFoods`/`getDrinks`/`getExtras` los hace `OrderEntryScreen`.
- `POST /api/place_order/` con `Idempotency-Key`.

### Contexts (`take_order.tsx`)

- `WaiterContext` → guard (`loading`, `waiter`) y `waiter.name` en el payload.
- `UserTypeContext` → `user_type` del pedido (metadatos, no permisos).
- `AlertContext` → `setAlertMessage`, `setOnDismiss` del Snackbar.

### Order payload (`OrderToPlace`)

Campos del `OrderDraft` compartido (`table`, `customer_name`, `food`, `drinks`, `extras`, `payment_type`, `comment`) más `waiter: waiter.name` y `user_type: userType`. El mozo no envía `customer_id`.

## Invariants

- Guard: mientras `waiterCtx.loading` es `true` se renderiza `ActivityIndicator`; cuando termina y no hay `waiter`, `router.replace("/")`. No hay temporizadores de 100 ms.
- `useFocusRemount()` da una `key` que se renueva al enfocarse; al cambiar la key se descartan el formulario y se vuelven a montar las queries. `reset` (de la misma hook) se pasa a `OrderEntryScreen` para "Limpiar" y después de un envío exitoso.
- El botón "Continuar" se habilita con `totalPrice > 0 && !!customerName` (nombre en el campo "A nombre de..."). `totalPrice` se calcula en `useOrderForm` con `useMemo` sobre los tres mapas (comidas, bebidas y agregados).
- `TableTopBar` es un campo de texto controlado por `form.currentTable`/`form.setCurrentTable`: no hay `autoCurrentTable`, `forceAllTables`, rangos `from_table`/`to_table` ni store de mesas.
- El método de pago se elige en `ConfirmOrderModal` y arranca `""` en cada montaje; la cantidad `0` elimina el item del mapa y una positiva lo sobrescribe (`useOrderForm`).
- La clave de idempotencia vive en `OrderEntryScreen`: se regenera al cambiar mesa, total o comment, y otra vez tras un envío exitoso. Se envía en cada `placeOrder`.
- El pedido queda `PLACED` (tomado, pago pendiente); la caja lo pasa a `ACCEPTED` al verificar el pago.

## Side Effects

- HTTP: `GET /api/foods/`, `GET /api/drinks/`, `GET /api/extras/` (en `OrderEntryScreen`); `POST /api/place_order/` con `Idempotency-Key` al confirmar.
- Cache: `["foods"]`/`["drinks"]`/`["extras"]` se invalidan al enfocarse y después del mutar (éxito o error). `["orders"]` no se invalida aquí: la lista se actualiza por foco y polling.
- Storage: ninguno directo en la ruta (`waiter_obj` lo gestiona `_layout.tsx`).
- Navigation: el Snackbar de éxito instala `router.navigate("/waiter/orders")` en `onDismiss`; el guard usa `router.replace("/")`.
- UI feedback: `"Comanda enviada: #<orderId>"` o `"Error: <message>"`; los errores también se registran con `console.error`. El modal muestra el estado `isPending`.

## Verification

```bash
cd /Users/facundochaud/projects/penapp
npx tsc --noEmit
```

`npm test` ejecuta `jest --watchAll`, pero no hay test/spec en el repositorio. `npm run lint` tiene errores preexistentes y no se usa aquí.

## Child Contracts

- [Lista de pedidos del mozo](./orders/README.md) — `OrderListing` con acciones editar/cancelar/entregado.
- [Pantalla de edición (`[id]`)](./orders/%5Bid%5D/README.md) — edición y anulación con `OrderEditScreen`.
