# Client Role (`client`)

Rutas exclusivas del cliente: hacer un pedido, ver "Mis pedidos" y editar/cancelar solo mientras el pedido esté `PLACED`.

## Overview

| File | Role |
| --- | --- |
| `order.tsx` | Creación de pedido; delega el formulario a `OrderEntryScreen`. |
| `orders/index.tsx` | "Mis pedidos": `ClientOrderListing` filtrado por `customer_id`, con tarjetas grandes y acciones sobre `PLACED`. |
| `orders/[id]/edit.tsx` | Edición/anulación con `OrderEditScreen` y restricción `PLACED`. |

Las tres comparten `hooks/useOrderForm.ts`, `hooks/useFocusRemount.ts` y `components/OrderTaking/{OrderFormView,OrderEntryScreen,OrderEditScreen,CancelOrderModal}.tsx`. La lista usa además `components/ClientOrders/{ClientOrderListing,ClientOrderCard,clientOrderStatus}.tsx`. Las rutas solo aportan guards, las callbacks con el rol (`customer_id`, `customer_name`, `user_type`) y navegación/Snackbar.

`customer_id` se genera en `app/index.tsx` al "Entrar como cliente" (`crypto.randomUUID()` con fallback), se persiste en el dispositivo y se manda al backend como query param/body. **No es autenticación real**: es un identificador tipo bearer; quien lo conozca puede leer, editar o cancelar esos pedidos. Limitación conocida y deliberada del diseño actual.

Semántica de negocio: `PLACED` = pedido tomado, pago pendiente ("Acercate a pagar a la caja"); `ACCEPTED` = la caja verificó el pago ("Pago confirmado"). El cliente no aprueba pagos: esa acción es de caja.

Parent: [app](../README.md)

## Interface

### Routes

- `/client/order` — `order.tsx`.
- `/client/orders` — `orders/index.tsx`.
- `/client/orders/[id]/edit` — `orders/[id]/edit.tsx` (oculto en el drawer).

Drawer: `client/orders/index` ("Mis pedidos") y `client/order` ("Hacer pedido") se muestran con `isClient = !!clientCtx.client && !auth.user`; la edición tiene `display: "none"`. Los guards esperan `clientCtx.loading === false` y hacen `router.replace("/")` si no hay `client`. Ver [app](../README.md).

### Contexts

- `ClientContext` (`contexts/ClientContext.tsx`): `{ client: ClientInfo | null, setClient, clearClient, loading }`. `ClientInfo` = `{ clientId, name, table?, whatsapp? }`. `loading` arranca `true` y se pone `false` en el `finally` de la lectura de `AsyncStorage`. `setClient` persiste; `clearClient` borra las claves.
- `AlertContext`: `setAlertMessage` y `setOnDismiss` para el Snackbar global.
- No se usa `WaiterContext` ni `AuthContext` en estas rutas. Login de staff y "Entrar como cliente" se excluyen mutuamente en `_layout.tsx`/`index.tsx`.

### Shared hooks/components

- `useOrderForm`: estado del formulario, `hydrateFromOrder` (lee `order.customer_name`, mesa, comentario, pago y cantidades) y `toDraft()`.
- `useFocusRemount`: key remount al enfocarse; `reset` para limpiar el formulario.
- `OrderEntryScreen`, `OrderEditScreen`, `OrderFormView`, `CancelOrderModal`: creación, edición, presentación y confirmación de anulación.

### React Query keys

- `["foods"]`, `["drinks"]`, `["extras"]` — catálogos (en los componentes compartidos, sin `enabled: isFocused`).
- `["orders", { customer_id }]` — lista (`OrderListing`).
- `["client_order", id]` — edición (query key de la ruta).

Root `QueryClient`: `staleTime` de 5 min y `retry: 1`. `OrderListing` sondea cada 10 s solo enfocada.

### `useApi` calls

| Call | Endpoint | Uso |
| --- | --- | --- |
| `placeOrder` | `POST /api/place_order/` | `order.tsx`, con `Idempotency-Key`. |
| `getOrders` | `GET /api/orders/?customer_id=<id>` | Lista, vía `OrderListing`. |
| `getClientOrder(id, customerId)` | `GET /api/orders/<id>/?customer_id=<id>` | Edición. |
| `updateOrder` | `PUT /api/orders/<id>/` | Guardar edición, con `Idempotency-Key`. |
| `cancelClientOrder(id, customerId, headers)` | `POST /api/orders/<id>/cancel/` | Anular desde la lista y desde la edición, con `Idempotency-Key`. |

### Payload

- Creación: `OrderDraft` + `customer_id: client.clientId`, `customer_whatsapp: client.whatsapp`, `user_type: UserType.Customer`. El formulario arranca con `initialTable={client.table ?? ""}` e `initialCustomerName={client.name}`.
- Edición: `OrderDraft` + `customer_id`, `customer_name: draft.customer_name || client.name`, `user_type: UserType.Customer`.

## Invariants

- `PLACED_ONLY = (order) => order.last_status.status === "PLACED"` se usa como `canEdit` y `canCancel` en la edición. Después de `ACCEPTED`/`REJECTED`/`CANCELED`, `OrderEditScreen` llama una vez a `onNotEditable`, no renderiza el formulario y la ruta muestra "El pedido ya fue aceptado/pagado y no se puede modificar" con navegación a la lista.
- La lista devuelve acciones solo si `last_status.status === "PLACED"`: "Editar" (navega a `/client/orders/[id]/edit`) y "Cancelar" (abre `CancelOrderModal`). Ningún otro estado ofrece acciones.
- Buckets de la lista: activos `["PLACED", "ACCEPTED", "PREPARING", "PREPARED", "PICKED_UP"]`; inactivos ("Pasadas") `["REJECTED", "DELIVERED", "CANCELED"]`. Igual que en las listas de mozo.
- La lista del cliente no usa `OrderListing` ni `OrderMasonry`: `ClientOrderListing` muestra una sola columna de tarjetas grandes, ordenadas por `id` descendente, con “En curso” y “Anteriores” (esta última colapsada por defecto). `ClientOrderCard` deriva etiquetas, íconos, colores y mensajes desde `CLIENT_STATUS_META` y ofrece `Editar`/`Cancelar` sólo en `PLACED`, sin modal de detalle. `CancelOrderModal` sigue siendo la confirmación de anulación.
- Idempotencia: `placeOrder`, `updateOrder` y `cancelClientOrder` envían `Idempotency-Key`. En edición hay claves separadas para guardar y cancelar, regeneradas justo antes de cada mutación. Los botones de cambio de estado de `OrderListing` no envían esa cabecera (la cancelación del cliente usa `cancelClientOrder`, sí la envía).
- Al cancelar desde la lista se regenera la clave en éxito y error, se invalida `["orders"]` y se cierra el modal.
- El cliente no elige mozo ni aprueba pagos: `user_type` siempre es `Customer` y el identificador de mozo lo asigna la ruta de mozo.

## Side Effects

- Storage: `client_id`, `client_name`, `client_table`, `client_whatsapp` en `AsyncStorage` (`expo-sqlite/kv-store`), gestionados por `ClientProvider`/`clearClient`. La ruta `/logout` es una pantalla de confirmación: solo al confirmar llama a `auth.logout()` y `clearClient()`; si el usuario es cliente muestra un cartel rojo en negrita que advierte que no podrá volver a ver sus pedidos. `AuthProvider.logout()` por sí solo limpia el mozo, no el cliente.
- HTTP: catálogos y `POST /api/place_order/` al crear; `GET /api/orders/?customer_id=` (10 s enfocada) en la lista; `POST /api/orders/<id>/cancel/` al cancelar desde la lista; `GET /api/orders/<id>/?customer_id=`, `PUT /api/orders/<id>/` y `POST /cancel/` en la edición.
- Cache: `OrderEntryScreen` invalida `["foods"]`/`["drinks"]`/`["extras"]` al enfocarse y tras mutar; `OrderListing` invalida `["orders"]` en foco, botón "Actualizar" y acciones; `OrderEditScreen` invalida `["client_order"]` (y por prefijo `["client_order", id]`), `["foods"]`, `["drinks"]` y `["extras"]`.
- Navigation: guards a `/`; "Hacer pedido" → `/client/order`; "Editar" → `/client/orders/[id]/edit`; tras crear/guardar/cancelar, `router.navigate("/client/orders")` al descartar el Snackbar.
- UI feedback: `"Pedido #<id> realizado. Acercate a pagar a la caja."`, `"Pedido actualizado"`, `"Pedido cancelado"`, `"El pedido ya fue aceptado/pagado y no se puede modificar"` y `"Error: <message>"`; errores también en `console.error`.

## Verification

```bash
cd /Users/facundochaud/projects/penapp
npx tsc --noEmit
```

`npm test` ejecuta `jest --watchAll`, pero no hay test/spec en el repositorio. `npm run lint` tiene errores preexistentes y no se usa aquí.

## Child Contracts

No hay READMEs hijos dentro de `client/`. Las tres rutas viven en `client/order.tsx`, `client/orders/index.tsx` y `client/orders/[id]/edit.tsx`. El detalle de la lista está en `components/ClientOrders/` y el de la edición en `components/OrderTaking/`; `components/OrderListing.tsx` queda reservado para las vistas de staff.
