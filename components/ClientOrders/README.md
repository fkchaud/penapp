# ClientOrders — vista de pedidos del cliente

> Presentación exclusiva del rol cliente para “Mis pedidos”: una sola columna
> de tarjetas grandes, autocontenidas, sin masonry y sin modal de detalle.
> Las listas de mozo/caja/cocina siguen usando `OrderListing` + `OrderMasonry`.

Parent: [../README.md](../README.md)

## Overview

| File | Export | Role |
| --- | --- | --- |
| `clientOrderStatus.ts` | `ClientStatusMeta`, `CLIENT_STATUS_META`, `CLIENT_ACTIVE_STATUSES`, `CLIENT_INACTIVE_STATUSES`, `CLIENT_PROGRESS_STEPS`, `clientProgressIndex` | Etiquetas, íconos, colores, mensajes, buckets y mapa de progreso por `OrderStatus`. |
| `ClientOrderCard.tsx` | `ClientOrderCard`, `ClientOrderCardProps` | Tarjeta grande: número, mesa, último cambio, estado, progreso, callout, ítems con subtotal (sufijo "(eliminado)" para ítems con borrado lógico), comentario, total, pago y acciones `Editar`/`Cancelar` para `PLACED`. |
| `ClientOrderListing.tsx` | `ClientOrderListing`, `ClientOrderListingProps` | Query/polling, orden descendente, secciones “En curso”/“Anteriores”, estados de carga/error/vacío, pull-to-refresh y botón de refresco. |

## Interface

### `ClientOrderCard`

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `order` | `Order` | yes | — |
| `inactive` | `boolean` | no | `false` |
| `onEdit` | `(order: Order) => void` | no | — |
| `onCancel` | `(order: Order) => void` | no | — |

La tarjeta no navega ni muta: sólo llama a los callbacks. Las acciones se
renderizan únicamente cuando `status === "PLACED" && onEdit && onCancel`.

El detalle agrupa `Comida`, `Bebidas` y `Agregados` (este último sólo si
`order.extras` tiene líneas); `hasItems` suma los tres arreglos. Cada línea
muestra cantidad, nombre y subtotal (`quantity * price`).

`PaymentMethodLabel` y `PaymentMethodIcon` se reutilizan desde
`@/components/OrderCard`. Si `payment_type` viniera vacío, se muestra
`Sin especificar` y se oculta el ícono.

### `ClientOrderListing`

| Prop | Type | Required |
| --- | --- | --- |
| `customerId` | `string` | yes |
| `onCreateOrder` | `() => void` | yes |
| `onEditOrder` | `(order: Order) => void` | yes |
| `onCancelOrder` | `(order: Order) => void` | yes |

La ruta `app/client/orders/index.tsx` aporta esos callbacks: navegación a
`/client/order` y `/client/orders/[id]/edit`, y apertura de `CancelOrderModal`
(que conserva la mutación con `Idempotency-Key`).

### `clientOrderStatus.ts`

- `CLIENT_STATUS_META: Record<OrderStatus, ClientStatusMeta>` cubre los 8
  estados. Cada entrada define `label`, `icon` (nombre de MaterialCommunityIcons),
  `iconColor` (hex), clases Tailwind completas para pill/barra/callout y un
  `message` opcional.
- Buckets: activos `PLACED`, `ACCEPTED`, `PREPARING`, `PREPARED`, `PICKED_UP`;
  inactivos `REJECTED`, `DELIVERED`, `CANCELED`.
- `CLIENT_PROGRESS_STEPS` tiene 5 pasos: Recibido, Pagado, Preparando, Listo,
  Retirado. `clientProgressIndex` devuelve `-1` para `REJECTED`/`CANCELED` (sin
  barra) y el último índice para `DELIVERED` (barra completa).

## Invariants

- La tarjeta grande reemplaza al modal: un pedido se lee completo en la lista.
- El fondo de la pantalla es explícitamente claro (`bg-[#f7f3ee]`); no depende
  del tema oscuro de Paper.
- Las clases Tailwind son literales completos en el código; no se construyen con
  interpolación, para que NativeWind las detecte.
- `Button` de Paper se estilo con `style`/`contentStyle`, nunca con `className`.
- La query usa la misma key que la lista compartida,
  `["orders", { customer_id }]`, por lo que la cancelación del cliente
  (que invalida `["orders"]`) refresca ambas por prefijo.
- El orden es `id` descendente, a diferencia del backend (ascendente).
- “Anteriores” arranca colapsada y sólo aparece si hay pedidos inactivos.
- No se agregaron dependencias ni cambios de backend.

## Verification

```bash
cd /Users/facundochaud/projects/penapp
npx tsc --noEmit
npx eslint components/ClientOrders app/client/orders/index.tsx
```
