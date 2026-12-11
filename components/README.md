# PenApp Components

> Presentational layer for PenApp: order cards, polling order listings, a
> masonry grid for staff and a separate large-card listing for clients, and
> generic top/bottom bars. Components render server-shaped domain objects and
> delegate all data access, role decisions, and session knowledge to callers
> and hooks.

## Overview

| File | Export | Role |
| --- | --- | --- |
| `OrderCard.tsx` | `OrderCard`, `StatusLabel`, `PaymentMethodLabel`, `PaymentMethodIcon` | Compact read-only summary card for one `Order`: ticket number (`order_number`, falling back to `id`), customer/waiter, table, food/drink/extra lines (suffix "(eliminado)" for soft-deleted items), comment, total, payment icon, status chip, and a client-only payment reminder. Also exports the payment label/icon maps reused by the client card. |
| `OrderListing.tsx` | `OrderListing`, `OrderActionsBuilder` (type) | Staff listing: owns the orders query, splits active vs. past orders by caller-provided status arrays, and opens a modal with `OrderCard` plus caller-built actions. |
| `OrderMasonry.tsx` | `OrderMasonry` (default) | Responsive `FlashList` masonry grid of tappable `OrderCard`s with pull-to-refresh. |
| `ClientOrders/clientOrderStatus.ts` | `ClientStatusMeta` (type), `CLIENT_STATUS_META`, `CLIENT_ACTIVE_STATUSES`, `CLIENT_INACTIVE_STATUSES`, `CLIENT_PROGRESS_STEPS`, `clientProgressIndex` | Client-only presentation metadata: labels, icons, colors, status messages, buckets and progress mapping. |
| `ClientOrders/ClientOrderCard.tsx` | `ClientOrderCard`, `ClientOrderCardProps` (type) | Large self-contained client card: ticket number (`order_number`, or "Sin número" while unassigned), table/update time, status pill, progress, status callout, grouped items with subtotals (suffix "(eliminado)" for soft-deleted items), comment, total/payment and inline `Editar`/`Cancelar` actions for `PLACED`. |
| `ClientOrders/ClientOrderListing.tsx` | `ClientOrderListing`, `ClientOrderListingProps` (type) | Client-only single-column listing: owns the orders query/polling, sorts newest first, splits active/past, collapsible past section, loading/error/empty states, pull-to-refresh and a refresh button. No modal. |
| `TopBar.tsx` | `TopBar` | Container with the app's top-bar chrome (`p-2`, white, bottom border). |
| `BottomBar.tsx` | `BottomBar` | Container with the app's bottom-bar chrome (`p-3`, top border). |

Domain types are imported from `@/types`; `GetOrdersParams` and `useApi` from
`@/hooks/useApi`. None of these components reads a context or knows the
current role/session; role-dependent text and actions arrive as props.

Child directories:

- [OrderTaking](./OrderTaking/README.md) — Controlled table input, item picking, shared order form view, creation/edit shells, and confirmation modals.
- [ClientOrders](./ClientOrders/README.md) — Client-only large-card orders listing and its presentation metadata.

## Interface

### `OrderCard`

Props type is an inline object literal (no exported alias):

| Prop | Type | Required |
| --- | --- | --- |
| `order` | `Order \| null` | yes |
| `className` | `string` | no |
| `style` | `ViewStyle` | no |

Additional props are spread onto the root `View` via an untyped `...props` rest.
This compact card is used by the staff listing; the client uses
`ClientOrderCard` instead. `OrderCard` reads `ClientContext` and appends a
"Acercate a pagar a la caja" message for `PLACED` orders when a client session
exists. Item lines render foods, then drinks, then an extra block only when
`order.extras` has entries.

Also exported from `OrderCard.tsx`:

- `PaymentMethodLabel: Record<PaymentType, string>` — `CASH`/`TRANSFER`/`MERCADOPAGO`/`VOUCHER` → Spanish labels.
- `PaymentMethodIcon: Record<PaymentType, { name: string; lightColor: string; darkColor: string }>` — icon name per payment type.
- `StatusLabel: ({ status }: { status: OrderStatus }) => JSX.Element` — standalone `react-native-paper` `Chip`.

`OrderCard` itself consumes a module-private `StatusLabels` record (text,
Tailwind class, `isDark`), not the exported `StatusLabel`.

### `OrderListing` — props `OrderListingProps` (local, not exported)

| Prop | Type | Required |
| --- | --- | --- |
| `activeOrderStatuses` | `OrderStatus[]` | yes |
| `inactiveOrderStatuses` | `OrderStatus[]` | yes |
| `orderActionsBuilder` | `OrderActionsBuilder` | yes |
| `beforeComponent` | `React.ReactNode` | no |
| `getOrderParams` | `GetOrdersParams` | no |

```ts
type OrderActionsBuilder = (
  order: Order | null,
  onActionClose: () => void,
  onActionRefresh: (order: Order) => void,
) => React.ReactNode;

interface GetOrdersParams {
  waiter?: string;
  customer_id?: string;
  status?: OrderStatus | OrderStatus[];
}
```

`OrderActionsBuilder` is exported; `OrderListingProps` is not. `OrderListing`
is used only by staff routes; the client route uses `ClientOrderListing`.

### `OrderMasonry` — props `Props` (local, default export)

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `orders` | `Order[]` | yes | — |
| `onPressCard` | `(order: Order) => void` | yes | — |
| `onRefresh` | `() => Promise<void>` | yes | — |
| `maxWidth` | `number` | no | `180` |
| `inactive` | `boolean` | no | `false` |
| `className` | `string` | no | — |
| `touchableOpacityClassName` | `string` | no | — |
| `orderCardClassName` | `string` | no | — |
| `style` | `ViewStyle` | no | — |
| `touchableOpacityStyle` | `ViewStyle` | no | — |
| `orderCardStyle` | `ViewStyle` | no | — |

Renders `@shopify/flash-list`'s `FlashList` with `masonry` and
`numColumns = Math.floor(screenWidth / maxWidth)`. Each item is a
`TouchableOpacity` (`w-44 my-1.5`) wrapping `OrderCard`; when `inactive` the
card gets `opacity-50`.
`className` is accepted by the props type but is not applied in the JSX; the
other class/style props are used.

### `TopBar` / `BottomBar` — props `TopBarProps` / `BottomBarProps`

| Prop | Type | Required |
| --- | --- | --- |
| `children` | `ReactNode` (via `PropsWithChildren`) | yes |
| `className` | `string` | no |

Remaining props are spread onto the root `View`.

## Invariants

- **`OrderCard` is null-safe only at the top level.** It returns `null` when
  `order` is falsy; past that guard it dereferences `order.last_status.status`,
  `order.foods`, `order.drinks`, `order.payment_type`, and `order.total_price`
  unconditionally; `order.extras` is read defensively as `?? []` for orders
  serialized before the field existed. `order.customer_name`, `order.waiter`,
  `order.table`, and `order.comment` are guarded individually; the header prefers
  `customer_name` over `waiter.name`. `table` is a plain string from the API.
- **The client payment reminder lives in `OrderCard`.** It is derived from
  `ClientContext` and `PLACED`, not passed by callers. The client no longer
  renders this compact card; `ClientOrderCard` builds its own status messages
  from `CLIENT_STATUS_META`.
- **Cards mark soft-deleted items as "(eliminado)".** `OrderCard` and
  `ClientOrderCard` append that suffix when the nested `food`/`drink`/`extra`
  has `is_active === false`; the line, quantity, and current price are still
  rendered, so historical orders and totals stay readable.
- **Card status and payment lookups may be undefined.** `StatusLabels` and
  `PaymentMethodIcon` are `Record`-typed, yet the render guards with
  `statusLabel?.className` / `paymentMethodIcon &&`, so an out-of-contract key
  degrades instead of throwing in those spots. The `last_status.status` read in
  `StatusLabels[order.last_status.status]` still assumes `last_status` exists.
- **Two independent status vocabularies exist.** `OrderCard` uses the private
  `StatusLabels` table (`DELIVERED` → green, `CANCELED` → black/white,
  `isDark`), while the exported `StatusLabel` chip uses its own `conversion`
  table (`DELIVERED` → `white`, `CANCELED` → `cyan`). Labels agree; colors and
  dark-mode handling do not.
- **`OrderListing` renders a loading indicator until the query resolves.**
  `if (!orders) return <ActivityIndicator size="large" />` short-circuits before
  `beforeComponent`, the refresh button, and both grids.
- **The active/past partition is entirely caller-defined.** Both grids come from
  `orders.filter((o) => statuses.includes(o.last_status.status))` using
  `activeOrderStatuses` and `inactiveOrderStatuses`; an order whose status
  appears in neither array is rendered nowhere, and one in both appears twice.
- **`OrderListing` owns the polling query.** `useQuery` key
  `["orders", getOrderParams]`, `queryFn: getOrders(getOrderParams)`,
  `refetchInterval: isFocused ? 10000 : false`, `refetchOnMount: "always"`,
  `refetchOnWindowFocus: "always"`. The interval is gated on `useIsFocused()`
  because the drawer keeps visited screens mounted: without the guard the poll
  would keep running after navigating away. `getOrderParams` may filter by
  `waiter`, `customer_id`, and/or `status`; there is no pagination or result cap.
- **The past-orders section is conditional and collapsed by default.**
  `hideInactive` starts `true`; the section renders only when
  `inactiveOrders().length > 0`, and while hidden the grid carries `hidden`.
- **The modal is bound to both selection and focus.** It is
  `visible={!!currentOrder && isFocused}`; `currentOrder` is re-synced from each
  poll by id (`orders.find((o) => o.id == currentOrder.id)`), and a vanishing
  order leaves the stale object selected. The client listing does not use this
  modal: its cards are self-contained.
- **`onActionRefresh` ignores its argument.** `OrderListing` passes a zero-arg
  `() => invalidateOrders()` where `OrderActionsBuilder` expects
  `(order: Order) => void`; TypeScript accepts the narrower arity, and no
  order-specific refresh occurs.
- **Modal card scaling is width-derived.** `cardScale()` returns `2` above
  `256 / 0.45`px and a linear ratio below, applied as a `transform.scale` around
  a fixed `width: 256` card.
- **`OrderMasonry` has no empty-state and no column floor.**
  `numColumns = Math.floor(screenWidth / 180)` can evaluate to `0` on a viewport
  narrower than `maxWidth`, which is not a valid column count; there is no guard.
- **`OrderMasonry` refresh state is local and promise-bound.** `refreshing`
  becomes `true` immediately and returns to `false` in a `finally` block, so
  both resolution and rejection of `onRefresh()` clear the spinner.
- **`TopBar`/`BottomBar` are pure layout.** They add no behaviour beyond
  `className` concatenation and prop spreading; `TopBar` always applies its base
  classes before any caller `className`.
- **`ClientOrderListing` is single-column and client-only.** It duplicates the
  `OrderListing` query config (`["orders", { customer_id }]`, 10s poll gated by
  `useIsFocused`) but never renders masonry or a detail modal. It sorts by `id`
  descending, splits by `CLIENT_ACTIVE_STATUSES`/`CLIENT_INACTIVE_STATUSES`,
  and starts with past orders collapsed. When `getOrders` resolves `undefined`
  after the first load, it shows a retry state instead of an endless spinner.
- **`ClientOrderCard` is self-contained.** It derives status text, icon, colors
  and callouts from `CLIENT_STATUS_META`; it renders `Editar`/`Cancelar` only for
  `PLACED` and delegates both to callbacks. It has no context reads, navigation
  or mutation logic. All Tailwind classes are full literals so NativeWind can
  compile them.

## Side Effects

- `OrderListing`: HTTP `GET /api/orders/` through `useApi().getOrders`, with
  optional `waiter`, `customer_id`, and `status` query parameters (status arrays
  joined by `,`), executed by React Query on mount, every 10s while the screen
  is focused (`refetchInterval: false` on blur), and on window focus.
- `OrderListing`: `queryClient.invalidateQueries({ queryKey: ["orders"] })` on
  screen focus, on the `Actualizar` button, on pull-to-refresh from either grid,
  on `onActionClose`, and on `onActionRefresh`.
- `OrderListing`: local `currentOrder` / `hideInactive` state controls modal
  open/close and section collapse; it calls the caller's `orderActionsBuilder`
  with `(order, onActionClose, onActionRefresh)`.
- `OrderMasonry`: invokes the `onRefresh` promise on pull-to-refresh and sets its
  local `refreshing` flag.
- `ClientOrderListing`: HTTP `GET /api/orders/?customer_id=<id>` through
  `useApi().getOrders`, on mount, every 10s while focused and on window focus;
  invalidates `["orders"]` on focus, pull-to-refresh and the refresh icon
  button. Local `showPast` / `refreshing` state only.
- `ClientOrderCard`, `StatusLabel`, `TopBar`, `BottomBar`: render-only; no
  effects, timers, I/O or global writes. `OrderCard` reads `ClientContext`.
- No global state stores are written; the only outward-facing data flow is
  through props and the React Query cache.

## Verification

```bash
cd /Users/facundochaud/projects/penapp && npx tsc --noEmit
```

`npm run lint` is intentionally not used here: the repository has pre-existing
lint errors unrelated to these files.
