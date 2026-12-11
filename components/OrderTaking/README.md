# OrderTaking Components

> Controlled form controls plus the two order screens built from them: a
> presentational form view, a creation shell, an edit shell, and shared
> confirmation modals.

Domain data lives in `useOrderForm` / the route, not in the presentational
controls. Creation and edit shells own queries, mutations, and idempotency
keys, but never decide the role: the route supplies `submitOrder` /
`saveOrder` / `cancelOrder` and the `canEdit` / `canCancel` predicates.

## Overview

| File | Exported symbol | Role |
| --- | --- | --- |
| `TableTopBar.tsx` | `TableTopBar` | Controlled `TopBar` with a free-text table input and an optional ticket-number input; no context, focus, or auto-selection. |
| `FoodPicker.tsx` | `FoodPicker` | Three-section (`Comida`, `Bebida`, `Agregados`) `SectionList` of buyable items with per-item quantity steppers and per-section collapse. |
| `ConfirmBottomBar.tsx` | `ConfirmBottomBar` | `BottomBar` with comment input, running total, and cancel/continue actions. |
| `ConfirmOrderModal.tsx` | `ConfirmOrderModal` | Checkout `Modal` showing the cart, payment-method radio group, and confirm action. |
| `OrderFormView.tsx` | `OrderFormView` | Presentational composition of the four controls plus the "A nombre de..." input. |
| `OrderEntryScreen.tsx` | `OrderEntryScreen`, `OrderEntryScreenProps` | Creation logic: menu queries, idempotency, submit, and result callbacks. |
| `OrderEditScreen.tsx` | `OrderEditScreen`, `OrderEditScreenProps` | Edit logic: load/hydrate, save, cancel, and permission callbacks. |
| `CancelOrderModal.tsx` | `CancelOrderModal` | Shared cancellation confirmation modal. |

The internal `BuyableItem` component in `FoodPicker.tsx` is not exported.

Props types for the presentational controls and for `OrderFormView` /
`CancelOrderModal` are local, non-exported `type` aliases; the two screen prop
types are exported. Domain types (`Extra`, `Item`, `ItemById`, `Order`,
`OrderDraft`, `QuantityByExtra`, `QuantityByItem`, `PaymentType`, `UserRole`)
come from `@/types`; `OrderForm` comes from `@/hooks/useOrderForm`.

## Interface

### `TableTopBar` — props `TableTopBarProps`

| Prop | Type | Required |
| --- | --- | --- |
| `currentTable` | `string` | yes |
| `setCurrentTable` | `(table: string) => void` | yes |
| `orderNumber` | `string` | no |
| `setOrderNumber` | `(orderNumber: string) => void` | no |

Renders `TopBar` → `A nombre de:` input → a row with the `Mesa` outlined
`TextInput` (`label="Mesa:"`, value `currentTable`) and, when `setOrderNumber`
is provided, a second outlined `TextInput` (`label="Nº de pedido:"`, value
`orderNumber ?? ""`) sharing the row. Fully controlled: no `useState`,
`useEffect`, `useIsFocused`, or `ClientContext`. It never auto-selects a table;
initial values come from `useOrderForm`'s `initialTable` (for example the
client's table from `ClientContext` at the route level). The ticket-number
inputs are used only by the manual cashier/chef order screen, so waiter and
client flows keep the original single-table layout.

### `FoodPicker` — props `FoodPickerProps`

| Prop | Type | Required |
| --- | --- | --- |
| `foods` | `Item[]` | yes |
| `drinks` | `Item[]` | yes |
| `extras` | `Extra[]` | yes |
| `foodToOrder` | `QuantityByItem` (`Map<Item, number>`) | yes |
| `drinksToOrder` | `QuantityByItem` (`Map<Item, number>`) | yes |
| `extrasToOrder` | `QuantityByExtra` (`Map<Extra, number>`) | yes |
| `addFoodToOrder` | `(item: Item, quantity: number) => void` | yes |
| `addDrinksToOrder` | `(item: Item, quantity: number) => void` | yes |
| `addExtraToOrder` | `(item: Extra, quantity: number) => void` | yes |

Sections are `{ title: "Comida", data: foods }`, `{ title: "Bebida", data:
drinks }` and, only when `extras.length > 0`, `{ title: "Agregados", data:
extras }`. The active section title selects both the quantity source and the
`add*ToOrder` callback. Each header is a `Pressable` with a chevron and a badge
showing the selected quantity; collapse is applied by rendering that section
with `data: []`, so the header stays visible. All sections start expanded and
collapse state is independent per section (no accordion).

Items with `is_active === false` (borrado lógico) render `nombre (eliminado)`,
hide price/stock, and cannot be incremented; `minus` stays enabled so an
existing line can be reduced or removed.

### `ConfirmBottomBar` — props `ConfirmBottomBarProps`

| Prop | Type | Required |
| --- | --- | --- |
| `comment` | `string` | yes |
| `setComment` | `(comment: string) => void` | yes |
| `totalPrice` | `number` | yes |
| `cancelText` | `string` | yes |
| `onCancel` | `() => void` | yes |
| `onContinue` | `() => void` | yes |
| `isEnabled` | `boolean` | yes |
| `commentInputRef` | `Ref<TextInputInstance>` | no |

### `ConfirmOrderModal` — props `ConfirmOrderModalProps`

| Prop | Type | Required |
| --- | --- | --- |
| `modalVisible` | `boolean` | yes |
| `setModalVisible` | `(visible: boolean) => void` | yes |
| `foodToOrder` | `QuantityByItem` | yes |
| `drinksToOrder` | `QuantityByItem` | yes |
| `extrasToOrder` | `QuantityByExtra` | yes |
| `totalPrice` | `number` | yes |
| `paymentMethod` | `PaymentType \| ""` | yes |
| `setPaymentMethod` | `(paymentMethod: PaymentType) => void` | yes |
| `onConfirm` | `() => void` | yes |
| `isLoading` | `boolean` | yes |
| `orderNumber` | `string` | no |
| `showOrderNumberWarning` | `boolean` | no |

Payment radio options: `CASH` and `TRANSFER` always; `VOUCHER` only when
`AuthContext.actingRole` is `Manager`, `Cashier`, or `Chef` (`UserRole` values).
`selectedId` is bound to `paymentMethod`. A `TRANSFER` selection additionally
renders `Alias: seminario.mendoza`. There is no `table` prop and no voucher
table-number check.

When `orderNumber` is non-empty the modal shows `Nº de pedido: <value>` with the
cart summary. With `showOrderNumberWarning` (used by the manual cashier/chef
screen) and an empty/whitespace number, it renders a red but non-blocking
warning: the confirm button is unaffected (it only depends on
`paymentMethod`).

### `OrderFormView` — props `OrderFormViewProps`

| Prop | Type | Required |
| --- | --- | --- |
| `form` | `OrderForm` | yes |
| `cancelText` | `string` | yes |
| `onCancel` | `() => void` | yes |
| `onConfirm` | `() => void` | yes |
| `isLoading` | `boolean` | yes |
| `isEnabled` | `boolean` | yes |
| `foods` | `Item[]` | yes |
| `drinks` | `Item[]` | yes |
| `extras` | `Extra[]` | yes |

Wraps everything in `PaperProvider theme={Theme}`, renders
`ConfirmOrderModal`, a `View` that blurs the comment input on outside touch,
`TableTopBar`, the `A nombre de...` `TextInput` (error when `customerName` is
empty), `FoodPicker`, and `ConfirmBottomBar`. `onContinue` opens the local
confirm modal; the modal's confirm button calls `onConfirm`. It owns only
`confirmModalVisible` and `commentInputRef`; all form data comes from `form`.

### `OrderEntryScreen` — props `OrderEntryScreenProps`

| Prop | Type | Required |
| --- | --- | --- |
| `initialTable` | `string` | no |
| `initialCustomerName` | `string` | no |
| `submitOrder` | `(draft: OrderDraft, headers?: Record<string, string>) => Promise<{ orderId: number }>` | yes |
| `onPlaced` | `(orderId: number) => void` | yes |
| `onError` | `(message: string) => void` | yes |
| `reset` | `() => void` | yes |

No role or API knowledge: the route decides how to turn the draft into an
`OrderToPlace` (adding `waiter` / `customer_id` / `customer_whatsapp` /
`user_type`).

### `OrderEditScreen` — props `OrderEditScreenProps`

| Prop | Type | Required |
| --- | --- | --- |
| `orderId` | `string` | yes |
| `queryKey` | `readonly unknown[]` | yes |
| `loadOrder` | `() => Promise<Order>` | yes |
| `saveOrder` | `(draft: OrderDraft, headers?: Record<string, string>) => Promise<Order>` | yes |
| `cancelOrder` | `(headers?: Record<string, string>) => Promise<unknown>` | yes |
| `canEdit` | `(order: Order) => boolean` | yes |
| `canCancel` | `(order: Order) => boolean` | yes |
| `onSaved` | `() => void` | yes |
| `onCanceled` | `() => void` | yes |
| `onNotEditable` | `(order: Order) => void` | yes |
| `onError` | `(message: string) => void` | yes |

Also role-free: the route supplies the predicates and the field additions.

### `CancelOrderModal` — props `CancelOrderModalProps`

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `visible` | `boolean` | yes | — |
| `onDismiss` | `() => void` | yes | — |
| `onConfirm` | `() => void` | yes | — |
| `isLoading` | `boolean` | yes | — |
| `message` | `string` | no | `"¿Desea anular el pedido? Esta acción no se puede deshacer."` |

Buttons: `Anular pedido` (disabled while loading) and `No anular`.

## Invariants

- **Presentational controls are controlled.** `TableTopBar`, `FoodPicker`,
  `ConfirmBottomBar`, `ConfirmOrderModal`, `OrderFormView`, and
  `CancelOrderModal` hold no copy of cart, table, comment, or payment state
  (only `OrderFormView.confirmModalVisible` and its input ref are local).
- **`TableTopBar` never auto-selects a table.** It is a plain controlled input,
  so a client route must pass `initialTable` explicitly; removal of the former
  `ClientContext`/focus-driven auto-selection means a missing initial value
  leaves the field empty. The ticket-number inputs are opt-in via
  `setOrderNumber`; when omitted the component renders exactly as before.
- **Ticket numbers are optional.** `ConfirmOrderModal` never blocks on
  `orderNumber`; the warning is purely visual and only shown when the caller
  opts in with `showOrderNumberWarning`. Cashier approval shows the same warning
  outside this component.
- **`ConfirmOrderModal` reads `AuthContext` but not `UserTypeContext`.** A null
  auth context (or any other role) hides `VOUCHER`; `CASH` and `TRANSFER` are
  always offered. `Cancelar`, `onDismiss`, and `onRequestClose` only call
  `setModalVisible(false)`; `paymentMethod` stays owned by the caller.
- **Confirming requires a payment method.** The confirm button is
  `disabled={!paymentMethod || isLoading}` and shows `loading={isLoading}`.
- **`FoodPicker` keys quantities by id.** Each cart `Map<Item, number>` is
  flattened to `Map<id, number>` with `quantityById`; the lookup is
  `quantityMap.get(item.id) ?? 0`. The same component serves `Extra` because the
  internal shape only needs `id`, `name`, `price` and an optional `remaining`.
- **Stock only gates `Comida`/`Bebida`.** `trackStock` is `true` for foods and
  drinks (sold out when `remaining <= 0`; `plus` also blocked when
  `quantity + 1 > remaining`) and `false` for extras, which are always
  orderable. `minus` is disabled at quantity `0` or when the item is sold out,
  so it no longer emits negative quantities. Soft-deleted items
  (`is_active === false`) bypass the stock gate: `plus` is always disabled and
  `minus` stays enabled even with `remaining === 0`.
- **`ConfirmBottomBar` gates only `Continuar`.** `Continuar` is
  `disabled={!isEnabled}`; `Cancelar` is never disabled. The comment input is
  `multiline` with `maxLength={150}`, `blurOnSubmit`, and `returnKeyType="done"`.
- **`OrderFormView.isEnabled` gates opening the modal, not the final submit.**
  The confirm modal has its own payment-method gate. An empty
  `A nombre de...` field shows an error style but is not itself a hard gate;
  both screens pass `isEnabled = totalPrice > 0 && !!customerName`.
- **`OrderEntryScreen` idempotency.** It regenerates the key when
  `currentTable`, `totalPrice`, or `comment` changes, and again after a
  successful submit; the failure path invalidates menu queries but keeps the
  current key. Every submit sends `{ "Idempotency-Key": idemKey.current ?? "" }`.
- **`OrderEntryScreen.reset` is a remount callback from the route.** It is
  called on success (before `onPlaced`) and by `Limpiar`; the form's own
  `useOrderForm().reset` is not invoked here. Routes pass `useFocusRemount().reset`.
- **`OrderEditScreen` hydrates once per order id.** A `hydratedOrderId` ref
  prevents re-hydration on query refetches; items are looked up by id in the
  fetched `foods`/`drinks`/`extras` maps with the embedded
  `order.foods[].food` / `order.drinks[].drink` / `order.extras[].extra` as
  fallback. The maps are seeded from the catalog (active only) and then merged
  with the order's own lines, so a soft-deleted item still appears in the picker
  as "(eliminado)" and is not dropped when saving. `customerName` is hydrated
  from `order.customer_name` (previously omitted, so edits dropped it), along
  with `order.table`, `order.comment`, and `order.payment_type`.
- **`OrderEditScreen` reports non-editable orders once per id** via
  `reportedNotEditable`, then renders `null` when `canEdit(order)` is false.
  `Anular` opens `CancelOrderModal` only when `canCancel(order)` is true;
  otherwise the button is a no-op.
- **`OrderEditScreen` uses separate idempotency keys for save and cancel.**
  Each key is regenerated immediately before its own mutation, so a replayed
  save cannot return the result of a cancel (or vice versa). Both mutations
  invalidate the caller's `queryKey` plus `["foods"]` / `["drinks"]` /
  `["extras"]`, log via `console.error`, and report the error message through
  `onError`; the cancel modal closes on both success and failure.
- **Business rule lives in the routes, not in these components.** `PLACED`
  means payment pending; `ACCEPTED` means payment verified by cashier. Client
  routes use `PLACED`-only `canEdit`/`canCancel`, while the waiter route returns
  `true` unconditionally. `customer_id` is a bearer identifier used by client
  endpoints, not real authentication.

## Side Effects

- `OrderEntryScreen`: HTTP `GET /api/foods/`, `/api/drinks/` and `/api/extras/`
  via `useApi().getFoods/getDrinks/getExtras` under React Query keys `["foods"]`,
  `["drinks"]` and `["extras"]`; invalidates all three on focus
  (`useFocusEffect`) and after submit success/failure. These endpoints return
  only active items, so soft-deleted products never reach the create flow.
- `OrderEntryScreen`: calls `submitOrder(draft, headers)` through a mutation and
  reports `{ orderId }` via `onPlaced`, or a string via `onError`; logs errors
  with `console.error`.
- `OrderEditScreen`: `loadOrder()` under `[...queryKey, orderId]`, plus the same
  foods/drinks/extras queries; invalidates the caller's query key and the three
  menu keys after save/cancel (success or failure).
- `OrderEditScreen`: calls `saveOrder(draft, headers)` / `cancelOrder(headers)`
  through mutations, toggles `cancelModalVisible`, and logs errors with
  `console.error`.
- `ConfirmOrderModal`: reads `AuthContext.actingRole`; calls `setPaymentMethod`,
  `setModalVisible`, and `onConfirm`.
- `TableTopBar`, `FoodPicker`, `ConfirmBottomBar`, `OrderFormView`,
  `CancelOrderModal`: only caller callbacks and local UI state; no I/O, timers,
  context reads, or global store writes.

## Verification

```bash
cd /Users/facundochaud/projects/penapp && npx tsc --noEmit
```

`npm run lint` is intentionally not used here: the repository has pre-existing
lint errors unrelated to these files.
