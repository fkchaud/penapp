# `hooks/` — Shared React Hooks

## Overview

Platform-independent React hooks consumed by `app/` screens and `components/`. This
directory contains the application's only HTTP adapter (`useApi`), the shared
order-form state (`useOrderForm`), the focus-driven remount helper
(`useFocusRemount`), the client-side idempotency key holder (`useIdemKey`), the
per-cashier ticket-number memory (`useOrderNumberMemory`), and the light/dark
color-scheme helpers (`useThemeColor`, `useColorScheme`,
`useColorScheme.web`). Request caching and refetching are the responsibility of
callers (TanStack Query `useQuery` at the call sites). The only client
persistence in this layer is the suggested ticket number, written through
`storage.ts`.

| File | Responsibility |
| --- | --- |
| `useApi.tsx` | Axios-based HTTP client bound to the relative base `"/api/"`. Single source of all server endpoints, including client-order lookup/cancel. |
| `useOrderForm.ts` | Shared form state for order creation and editing; produces `OrderDraft`, never touches roles or the API. |
| `useFocusRemount.ts` | Remounts a screen on focus via a changing `key`, exposing `reset` for post-submit/post-cancel remounts. |
| `useIdemKey.tsx` | Holds one `crypto.randomUUID()` per component instance and exposes a regenerator. |
| `useOrderNumberMemory.ts` | Reads/writes the last ticket number entered by the logged-in cashier (AsyncStorage, keyed by staff name) and suggests the next one. |
| `useThemeColor.ts` | Resolves a color token for the active scheme, honoring per-call overrides. |
| `useColorScheme.ts` | Re-export of React Native's `useColorScheme`. |
| `useColorScheme.web.ts` | Web/SSR-stable override that always reports `'light'`. |

## Interface

### `useApi.tsx`

```ts
// Roles — coherentes con papi.subpapi.models.StaffRole
export type StaffRole = "waiter" | "cashier" | "chef" | "manager";
export const STAFF_ROLES: StaffRole[];
export const isStaffRole: (r: string) => r is StaffRole;

export interface GetOrdersParams {
  waiter?: string;
  customer_id?: string;
  status?: OrderStatus | OrderStatus[];
}

export interface UpdateOrderStatusParams {
  orderId: number | string;
  orderStatus: OrderStatus;
  orderNumber?: string;
  areFoodReady?: boolean;
  areDrinksReady?: boolean;
}

export interface UpdateOrderStatusApiParams {
  status: OrderStatus;
  order_number?: string;
  are_food_ready?: boolean;
  are_drinks_ready?: boolean;
}

// Request/response types (coherent with penapi serializers/views)
export interface LoginResponse { token: string; name: string; role: StaffRole }
export interface StaffMember { url: string; name: string; role: StaffRole; active: boolean }
export interface CreateStaffRequest { name: string; role: StaffRole; active?: boolean }
export interface StaffBulkItem { name: string; role: StaffRole }
export interface StockItem { id: number; url: string; name: string; initial_quantity: number }
export interface CreateStockRequest { name: string; initial_quantity: number }
export interface UpdateStockRequest { initial_quantity: number }
export interface CreateFoodRequest {
  name: string;
  price: number;
  icon?: string;
  units_per_pack?: number;
  stock?: StockRef | null;      // lectura
  stock_id?: number;            // escritura
}
export type UpdateFoodRequest = CreateFoodRequest;
export interface FoodBulkItem {
  name: string;
  price: number;
  icon?: string;
  stock?: string;          // nombre del stock, no id
  stock_name?: string;
  units_per_pack?: number;
  initial_quantity?: number;
}
export interface BulkError { index: number; error: string; item?: unknown }
export interface BulkResponse { created: number; updated: number; errors: BulkError[] }
// Drinks: misma forma que foods (DrinkSerializer coincide con FoodSerializer)
export type CreateDrinkRequest = CreateFoodRequest;
export type UpdateDrinkRequest = CreateFoodRequest;
export type DrinkBulkItem = FoodBulkItem;
// Extras: catálogo sin stock (ExtraSerializer: id, url, name, price, icon)
// La forma de dominio `Extra` es { id, name, price, icon? }.
export interface CreateExtraRequest { name: string; price: number; icon?: string }
export type UpdateExtraRequest = CreateExtraRequest;
export interface PlaceOrderResponse { orderId: number; orderNumber: string }
/** Respuesta de POST /api/orders/clear_all/ (solo manager): filas borradas por tabla. */
export interface ClearOrdersResponse {
  orders: number;
  ordered_food: number;
  ordered_drinks: number;
  ordered_extras: number;
  order_status_changes: number;
}

export const useApi: () => {
  // lectura
  getStaff: () => Promise<StaffMember[]>;
  getStocks: () => Promise<StockItem[]>;
  getWaiters: () => Promise<Waiter[]>;
  getFoods: () => Promise<Item[]>;
  getDrinks: () => Promise<Item[]>;
  getExtras: () => Promise<Extra[]>;
  getAllFoods: () => Promise<Item[]>;
  getAllDrinks: () => Promise<Item[]>;
  getAllExtras: () => Promise<Extra[]>;
  getOrders: (params?: GetOrdersParams) => Promise<Order[]>;
  getOrder: (id: string | number) => Promise<Order>;
  getClientOrder: (id: string | number, customerId: string) => Promise<Order>;
  // auth
  login: (name: string, pin: string) => Promise<LoginResponse>;
  // staff (manager)
  createStaff: (data: CreateStaffRequest) => Promise<StaffMember>;
  bulkStaff: (items: StaffBulkItem[]) => Promise<BulkResponse>;
  // stock (manager)
  createStock: (data: CreateStockRequest) => Promise<StockItem>;
  updateStock: (id: number, data: UpdateStockRequest) => Promise<StockItem>;
  // foods (manager)
  createFood: (data: CreateFoodRequest) => Promise<Item>;
  updateFood: (id: number, data: UpdateFoodRequest) => Promise<Item>;
  deleteFood: (id: number) => Promise<void>;
  setFoodActive: (id: number, isActive: boolean) => Promise<Item>;
  bulkFoods: (items: FoodBulkItem[]) => Promise<BulkResponse>;
  // drinks (manager)
  createDrink: (data: CreateDrinkRequest) => Promise<Item>;
  updateDrink: (id: number, data: UpdateDrinkRequest) => Promise<Item>;
  deleteDrink: (id: number) => Promise<void>;
  setDrinkActive: (id: number, isActive: boolean) => Promise<Item>;
  bulkDrinks: (items: DrinkBulkItem[]) => Promise<BulkResponse>;
  // extras (manager para escritura; lectura pública)
  createExtra: (data: CreateExtraRequest) => Promise<Extra>;
  updateExtra: (id: number, data: UpdateExtraRequest) => Promise<Extra>;
  deleteExtra: (id: number) => Promise<void>;
  setExtraActive: (id: number, isActive: boolean) => Promise<Extra>;
  // orders
  placeOrder: (
    order: OrderToPlace,
    headers?: Record<string, string>,
  ) => Promise<PlaceOrderResponse>;
  updateOrder: (
    orderId: number | string,
    order: OrderToPlace,
    headers?: Record<string, string>,
  ) => Promise<Order>;
  updateOrderStatus: (
    params: UpdateOrderStatusParams,
    headers?: Record<string, string>,
  ) => Promise<Order | undefined>;
  cancelClientOrder: (
    id: string | number,
    customerId: string,
    headers?: Record<string, string>,
  ) => Promise<Order>;
  // orders (manager): limpia todos los pedidos de prueba (no toca catálogo ni stock)
  clearAllOrders: () => Promise<ClearOrdersResponse>;
  updateWaiter: (waiter: Waiter) => Promise<Waiter | undefined>;
};
```

Endpoint mapping (all relative, no origin, no axios instance):

| Hook method | Verb | Path | Body / query | Return |
| --- | --- | --- | --- | --- |
| `getStaff` | GET | `/api/staff/` | — | `response.data.results` |
| `getStocks` | GET | `/api/stocks/` | — | `response.data.results` |
| `getWaiters` | GET | `/api/waiters/` | — | `response.data.results` |
| `getFoods` | GET | `/api/foods/` | — | `response.data.results` (sólo activos) |
| `getDrinks` | GET | `/api/drinks/` | — | `response.data.results` (sólo activos) |
| `getExtras` | GET | `/api/extras/` | — | `response.data.results` (sólo activos) |
| `getAllFoods` | GET | `/api/foods/` | `?include_inactive=1` | `response.data.results` (incluye inactivos) |
| `getAllDrinks` | GET | `/api/drinks/` | `?include_inactive=1` | `response.data.results` (incluye inactivos) |
| `getAllExtras` | GET | `/api/extras/` | `?include_inactive=1` | `response.data.results` (incluye inactivos) |
| `getOrders` | GET | `/api/orders/` | `?waiter=…`, `?customer_id=…`, and/or `?status=…` (URL-encoded, `&`-joined) | `response.data.results` |
| `getOrder` | GET | `/api/orders/{id}/` | — | raw `response.data` (`followResults: false`) |
| `getClientOrder` | GET | `/api/orders/{id}/?customer_id=…` | customer id in the query string | raw `response.data`; throws on failure |
| `login` | POST | `/api/auth/login/` | `{ name, pin }` | raw `response.data` (`{ token, name, role }`) |
| `createStaff` | POST | `/api/staff/` | `CreateStaffRequest` | raw `response.data` |
| `bulkStaff` | POST | `/api/staff/bulk/` | `{ items: StaffBulkItem[] }` | raw `response.data` (`BulkResponse`) |
| `createStock` | POST | `/api/stocks/` | `CreateStockRequest` | raw `response.data` |
| `updateStock` | PATCH | `/api/stocks/{id}/` | `UpdateStockRequest` | raw `response.data` |
| `createFood` | POST | `/api/foods/` | `CreateFoodRequest` | raw `response.data` |
| `updateFood` | PUT | `/api/foods/{id}/` | `UpdateFoodRequest` | raw `response.data` |
| `deleteFood` | DELETE | `/api/foods/{id}/` | — | `undefined` (204); **borrado lógico** (`is_active=False`) |
| `setFoodActive` | PATCH | `/api/foods/{id}/` | `{ is_active }` | raw `response.data` (reactivación) |
| `bulkFoods` | POST | `/api/foods/bulk/` | `{ items: FoodBulkItem[] }` | raw `response.data` (`BulkResponse`) |
| `createDrink` | POST | `/api/drinks/` | `CreateDrinkRequest` | raw `response.data` |
| `updateDrink` | PUT | `/api/drinks/{id}/` | `UpdateDrinkRequest` | raw `response.data` |
| `deleteDrink` | DELETE | `/api/drinks/{id}/` | — | `undefined` (204); **borrado lógico** (`is_active=False`) |
| `setDrinkActive` | PATCH | `/api/drinks/{id}/` | `{ is_active }` | raw `response.data` (reactivación) |
| `bulkDrinks` | POST | `/api/drinks/bulk/` | `{ items: DrinkBulkItem[] }` | raw `response.data` (`BulkResponse`) |
| `createExtra` | POST | `/api/extras/` | `CreateExtraRequest` | raw `response.data` |
| `updateExtra` | PUT | `/api/extras/{id}/` | `UpdateExtraRequest` | raw `response.data` |
| `deleteExtra` | DELETE | `/api/extras/{id}/` | — | `undefined` (204); **borrado lógico** (`is_active=False`) |
| `setExtraActive` | PATCH | `/api/extras/{id}/` | `{ is_active }` | raw `response.data` (reactivación) |
| `placeOrder` | POST | `/api/place_order/` | `OrderToPlace` | raw `response.data` (`{ orderId, orderNumber }`) |
| `updateOrder` | PUT | `/api/orders/{orderId}/` | `OrderToPlace` | raw `response.data` (serialized `Order`, not paginated) |
| `updateOrderStatus` | POST | `/api/orders/{orderId}/update_status` | `{ status, order_number?, are_food_ready?, are_drinks_ready? }` | raw `response.data`; throws on failure |
| `cancelClientOrder` | POST | `/api/orders/{id}/cancel/` | `{ customer_id }`, plus caller headers | raw `response.data`; throws on failure |
| `clearAllOrders` | POST | `/api/orders/clear_all/` | `{}` (solo manager) | raw `response.data` (`ClearOrdersResponse`); throws on failure (incl. `detail` de DRF en `error.response.data.detail`) |
| `updateWaiter` | PATCH | `/api/waiters/{name}/` | `{ name }` | raw `response.data`; `undefined` on 208 empty body |

`updateOrderStatus` uses the internal, non-exported interface
`UpdateOrderStatusApiParams { status: OrderStatus; order_number?: string; are_food_ready?: boolean; are_drinks_ready?: boolean }`
to translate camelCase params into the server's snake_case fields. `orderNumber`
is sent only when defined (empty string included), which lets cashier approval
assign or clear the ticket number; other callers omit it and the server keeps
the stored value.
`customer_id` is a bearer identifier supplied by the client context; it is not
an authentication token.

### `useIdemKey.tsx`

```ts
export const useIdemKey: () => {
  idemKey: MutableRefObject<string | null>;
  regenerateKey: () => void;   // useCallback con deps [] — estable entre renders
};
```

Consumers read the value as `idemKey.current` (e.g.
`{"Idempotency-Key": idemKey.current || ""}`) and call `regenerateKey()` to
start a new operation.

### `useOrderForm.ts`

```ts
export type OrderForm = {
  currentTable: string;
  setCurrentTable: (table: string) => void;
  customerName: string;
  setCustomerName: (name: string) => void;
  comment: string;
  setComment: (comment: string) => void;
  paymentMethod: PaymentType | "";
  setPaymentMethod: (payment: PaymentType) => void;
  foodToOrder: QuantityByItem;
  drinksToOrder: QuantityByItem;
  extrasToOrder: QuantityByExtra;
  addFoodToOrder: (food: Item, quantity: number) => void;
  addDrinkToOrder: (drink: Item, quantity: number) => void;
  addExtraToOrder: (extra: Extra, quantity: number) => void;
  totalPrice: number;
  hydrateFromOrder: (
    order: Order,
    foods: ItemById,
    drinks: ItemById,
    extras: ExtraById,
  ) => void;
  toDraft: () => OrderDraft;
  reset: () => void;
};

export const useOrderForm: (options?: {
  initialTable?: string;
  initialCustomerName?: string;
}) => OrderForm;
```

Holds table, name, comment, payment method, and three `Map` carts (foods,
drinks and extras). `totalPrice` is derived with `useMemo` from the three maps.
`addFoodToOrder` / `addDrinkToOrder` / `addExtraToOrder` set a positive quantity
or delete the entry for `<= 0`. `hydrateFromOrder` rebuilds the three maps by
item id (falling back to the item embedded in the order) and restores
`customer_name`, `table`, `comment`, and `payment_type`. `toDraft()` trims
`customer_name` and emits the role-free `OrderDraft` including `extras`;
`reset()` restores the initial table/name and clears everything else. No roles,
no API, no context.

### `useFocusRemount.ts`

```ts
export const useFocusRemount: () => {
  key: string;
  reset: () => void;
};
```

Initializes `key` with a random string, regenerates it on every focus via
`useFocusEffect`, and exposes `reset` for explicit remounts. Used by the four
order routes (`client/order`, `client/orders/[id]/edit`, `waiter/take_order`,
`waiter/orders/[id]/edit`) as the `key` of the entry/edit screen.

### `useOrderNumberMemory.ts`

```ts
export const incrementOrderNumber: (value: string) => string;

export const useOrderNumberMemory: () => {
  getSuggestedOrderNumber: () => Promise<string>;
  rememberOrderNumber: (value: string) => Promise<void>;
};
```

Persists the last ticket number entered by the logged-in cashier in
AsyncStorage under `last_order_number:<staff name>` (falling back to `staff`
when no auth session is present). `getSuggestedOrderNumber` returns `""` on
first use and otherwise `incrementOrderNumber(last)`, which increments the final
digit run while preserving prefix, zero-padding and suffix (`"A-0007"` →
`"A-0008"`). `rememberOrderNumber` trims the value and ignores empties, so a
cashier who approves without a number keeps the previous suggestion. This is
presentation state only: the server never derives or increments the number.

### `useThemeColor.ts`

```ts
export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof typeof Colors.light & keyof typeof Colors.dark,
): string;
```

### `useColorScheme.ts` / `useColorScheme.web.ts`

```ts
export { useColorScheme } from 'react-native';        // native
export function useColorScheme(): 'light';            // web (always)
```

## Invariants

1. **Relative base URL only.** `serviceUrl` is the literal `"/api/"`. No axios instance,
   `baseURL`, timeout, interceptor, or default header is configured, so the host origin is
   whatever serves the bundle (Expo dev server proxy / web origin).
2. **`getAny` defaults to unwrapping `results`.** The flag is computed as
   `!options || !("followResults" in options) || options.followResults`, which is `true` when
   `options` is omitted. `getOrder` is the only call site that passes `followResults: false`;
   `getClientOrder` bypasses `getAny` entirely and returns raw `response.data`.
3. **Failed `getAny` GETs resolve to `undefined`.** `getAny` catches every axios error, calls
   `console.error(error)`, and returns `undefined as unknown as T` without rethrowing. The
   declared return type is `Promise<T>` (no `undefined`), so every `get*` caller must treat a
   missing result as a failure (typically `?? []`). `getClientOrder` is the exception: it
   throws like a write method.
4. **Write errors are split by method.** `login`, `createStaff`, `bulkStaff`, `createStock`,
   `updateStock`, `createFood`, `updateFood`, `deleteFood`, `setFoodActive`, `bulkFoods`,
   `createDrink`, `updateDrink`, `deleteDrink`, `setDrinkActive`, `bulkDrinks`, `createExtra`,
   `updateExtra`, `deleteExtra`, `setExtraActive`, `placeOrder`, `updateOrder`,
   `updateOrderStatus`, `getClientOrder`, `clearAllOrders`, and
   `cancelClientOrder` log and then throw `Error(error.response.data.error)` when the server
   sent a JSON `error` field, else rethrow the original error (`clearAllOrders`
   also surfaces DRF's `detail` field). `updateWaiter` swallows all
   errors (resolves to `undefined`); callers cannot observe failure except through
   `console.error`.
5. **`getOrders` filter serialization.** Up to three filters are supported: `waiter`,
   `customer_id`, and `status`. A status array is joined with commas into a single `status=`
   value (server-side CSV parsing). Each parameter is `encodeURIComponent`-ed and parameters
   are joined with `&`.
6. **Falsy readiness flags are dropped.** `updateOrderStatus` attaches `are_food_ready` /
   `are_drinks_ready` only when the incoming value is truthy (`if (areFoodReady) …`), so
   `false` is never transmitted. A readiness flag cannot be reset through this adapter.
   `order_number` follows a different rule: it is included whenever `orderNumber !== undefined`
   (empty string included).
7. **Header passthrough is call-site supplied.** `placeOrder`, `updateOrder`,
   `updateOrderStatus`, and `cancelClientOrder` emit `{ ...(headers ?? {}) }` — an empty object
   when omitted. No `Idempotency-Key` or content-type is injected here; call sites pass it
   explicitly. `getClientOrder` and `updateWaiter` accept no headers.
8. **`updateOrder` returns the serialized order.** It returns `response.data` directly
   (`OrderViewSet.update` responds with the order, not a paginated envelope), matching
   `placeOrder`, `updateOrderStatus`, and `cancelClientOrder`, which also return
   `response.data`.
9. **One idempotency key per mount, with a stable regenerator.** `useIdemKey` lazily
   initializes a `useRef` during render and never regenerates on re-render; `regenerateKey`
   is a `useCallback` with an empty dependency list, so its identity stays stable and is safe
   to include in effect dependencies. Mutating `current` does not trigger a render. Depends on
   a global `crypto.randomUUID` implementation.
10. **`useOrderForm` keys carts on object identity.** Because `Item` and `Extra` are
    object types, two structurally equal items are distinct `Map` keys. There are three
    maps (foods, drinks, extras); `toDraft()` casts `paymentMethod` to `PaymentType`
    even though its state also allows `""`; the UI's confirm gate is what prevents an
    empty value from reaching the draft. `hydrateFromOrder` prefers fetched items by id
    over the embedded order items, which keeps the maps consistent with current menu
    objects.
11. **Remount discards form state and refetches.** `useFocusRemount` changes only the React
    `key` of the screen; the route's `reset` callback is also passed into `OrderEntryScreen`
    and invoked after a successful placement / on `Limpiar`.
12. **`PLACED` vs. `ACCEPTED` is a business rule enforced by routes.** `PLACED` means payment
    pending; `ACCEPTED` means the cashier verified payment. Client routes allow edit/cancel
    only while `PLACED`, while the waiter route has no status restriction. This hook layer
    only moves the draft and headers; role fields are added by the route.
13. **Color scheme fallback.** `useThemeColor` treats a `null` scheme as `'light'`; a truthy
    `props[theme]` wins over the token table; an empty-string override is ignored. Because
    `colorName` is constrained to the intersection of light/dark keys, both palettes must
    remain key-identical.
14. **Web always reports light.** Metro resolves `useColorScheme.web.ts` on web, returning a
    constant `'light'` so SSR and hydration markup match; dark mode is unreachable on web
    through this hook.
15. **Order-number memory is per logged-in staff.** `useOrderNumberMemory` keys AsyncStorage by
    `auth.user.name`, so two cashiers on the same device do not share a suggestion. The
    value is written only after a successful approval or manual order; a failed request must
    not advance the sequence.

## Side Effects

- Performs HTTP requests via `axios` on relative `/api/` paths when hook methods are invoked.
- Emits `console.error` on every caught request failure (all methods).
- Throws on failure for `login`, `createStaff`, `bulkStaff`, `createStock`, `updateStock`,
  `createFood`, `updateFood`, `deleteFood`, `setFoodActive`, `bulkFoods`, `createDrink`,
  `updateDrink`, `deleteDrink`, `setDrinkActive`, `bulkDrinks`, `createExtra`, `updateExtra`,
  `deleteExtra`, `setExtraActive`, `placeOrder`, `updateOrder`, `updateOrderStatus`,
  `getClientOrder`, `clearAllOrders`, and `cancelClientOrder`, preferring the server's JSON
  `error` field when present (`clearAllOrders` also surfaces `detail`). `updateWaiter` and the `getAny`-based GETs swallow all errors (resolve to
  `undefined`).
- `useApi` performs no state, storage, cookie, or cache writes and owns no mutable state;
  `useIdemKey` mutates a ref, `useOrderForm` uses local React state,
  `useFocusRemount` uses local state plus `useFocusEffect`, and
  `useOrderNumberMemory` reads/writes `localStorage` (through `storage.ts`).
- Declares no timers or subscriptions; `useFocusRemount` is the only hook here with a
  `useFocusEffect`.

## Verification

```bash
cd /Users/facundochaud/projects/penapp && npx tsc --noEmit
```

`tsc --noEmit` exercises these signatures under `strict: true` with the `@/*` path alias from
`tsconfig.json`, though it cannot catch the `undefined`-as-`T` mismatch of invariant 3 because
of `any` propagation. There are no unit tests for this directory; `npm test` runs
`jest --watchAll` against `jest-expo` for the whole app. `npm run lint` is intentionally not
used here: the repository has pre-existing lint errors unrelated to these files.
