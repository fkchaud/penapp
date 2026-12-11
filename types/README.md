# `types/` — Shared Domain Types

## Overview

Single barrel-free module of the app's domain model: order lifecycle, payment methods,
waiters, menu items, tables, the shared form draft (`OrderDraft`), the API write payload
(`OrderToPlace`), and the server order shape. Imported everywhere via the `@/types` path
alias. All declarations are ambient TypeScript except `UserType` (enum), `UserRole`
(enum), and `UserTypeByKey` (object), which are the only runtime values this module emits.

| File | Responsibility |
| --- | --- |
| `index.ts` | All shared domain types, the `UserType` / `UserRole` enums, and the `UserTypeByKey` lookup. |

## Interface

### Unions

```ts
export type OrderStatus =
  | "PLACED" | "ACCEPTED" | "REJECTED" | "PREPARING"
  | "PREPARED" | "PICKED_UP" | "DELIVERED" | "CANCELED";

export type PaymentType = "CASH" | "TRANSFER" | "MERCADOPAGO" | "VOUCHER";
```

### Entities

```ts
export type Waiter = { name: string };

export type WaiterTables = Waiter & { from_table: Table; to_table: Table };

/** Referencia anidada de stock tal como la devuelven FoodSerializer/DrinkSerializer. */
export type StockRef = {
  id: number;
  name: string;
  initial_quantity: number;
};

export type Item = {
  id: number;
  name: string;
  icon: string;
  price: number;
  remaining: number;
  stock?: StockRef | null;
  units_per_pack?: number;
  /** Borrado lógico: sigue visible en pedidos históricos, no en la toma. */
  is_active?: boolean;
};

/** Agregado global del pedido (mayonesa, sal, hielo...). No tiene stock. */
export type Extra = {
  id: number;
  name: string;
  price: number;
  icon?: string;
  /** Borrado lógico, igual que `Item.is_active`. */
  is_active?: boolean;
};

export type Table = { number: number };
```

`Table` and `WaiterTables` remain exported but are no longer referenced by the order
model or by `useApi`: order/payload `table` fields are plain strings.

### Order payloads

```ts
/** Payload del formulario compartido (mozo, cliente y pedido manual). */
export type OrderDraft = {
  table: string;
  customer_name: string;
  food: { id: number; quantity: number }[];
  drinks: { id: number; quantity: number }[];
  extras: { id: number; quantity: number }[];
  payment_type: PaymentType;
  comment: string;
};

/** Payload enviado a la API: agrega waiter/customer_id/customer_whatsapp/user_type. */
export type OrderToPlace = {
  waiter?: string;
  customer_id?: string;
  customer_name?: string;
  customer_whatsapp?: string;
  table?: string;
  /** Número del talonario físico; sólo staff autenticado puede asignarlo. */
  order_number?: string;
  food?: { id: number; quantity: number }[];
  drinks?: { id: number; quantity: number }[];
  extras?: { id: number; quantity: number }[];
  payment_type: PaymentType;
  comment?: string;
  user_type: UserType;
};
```

`OrderDraft` is produced by `useOrderForm().toDraft()` and consumed by
`OrderEntryScreen` / `OrderEditScreen`. Routes convert it into `OrderToPlace` by
adding role-specific fields: waiter routes add `waiter` and the acting
`user_type`; client routes add `customer_id`, `customer_whatsapp`, and
`UserType.Customer`. The manual cashier/chef route also adds `order_number` when
the field is non-empty; waiter/client routes never send it.

### Server read shape

```ts
export type Order = {
  id: number;
  /** Número del talonario físico; "" hasta que caja lo asigna al aprobar. */
  order_number: string;
  waiter?: Waiter;
  foods: OrderedFood[];
  are_food_ready: boolean;
  drinks: OrderedDrinks[];
  are_drinks_ready: boolean;
  extras: OrderedExtra[];
  table?: string;
  customer_id?: string;
  customer_name?: string;
  customer_whatsapp?: string;
  last_status: { status: OrderStatus; created_at: string };
  total_price: number;
  payment_type: PaymentType;
  comment: string;
};
```

`OrderedFood { food: Item; quantity: number }`, `OrderedDrinks { drink: Item; quantity: number }`
and `OrderedExtra { extra: Extra; quantity: number }` are declared but **not exported**;
they are only reachable through `Order["foods"]` / `Order["drinks"]` / `Order["extras"]`.

### Enums and lookup

```ts
export enum UserType {
  Undefined = "undef",
  Waiter = "waiter",
  Cashier = "cashier",
  Chef = "chef",
  Customer = "customer",
}

export const UserTypeByKey: { [index: string]: UserType } = {
  undef: UserType.Undefined,
  waiter: UserType.Waiter,
  cashier: UserType.Cashier,
  chef: UserType.Chef,
  customer: UserType.Customer,
};

export enum UserRole {
  Chef = "chef",
  Cashier = "cashier",
  Waiter = "waiter",
  Manager = "manager",
}
```

`UserRole` is used for staff/session roles (for example, to gate the `VOUCHER`
payment option in `ConfirmOrderModal`); `UserType` is the value sent as
`user_type` in `OrderToPlace`. There is no `UserType.Manager`: the layout maps the
manager role to `UserType.Cashier`.

### Helper aliases

```ts
export type ItemById = { [id: number]: Item };
export type ExtraById = { [id: number]: Extra };
export type QuantityByItem = Map<Item, number>;
export type QuantityByExtra = Map<Extra, number>;
```

## Invariants

1. **Wire literals are upper-snake for statuses and payments, lowercase for user types.**
   `OrderStatus` / `PaymentType` values are the exact strings `useApi` puts on the wire
   (query `status=`, body `status`, `payment_type`); `UserType` / `UserRole` values are
   lowercase (`undef`, `waiter`, `cashier`, `chef`, `customer`, `manager`). No serializer or
   case conversion exists anywhere in the codebase.
2. **`OrderStatus` membership is exactly eight values** and carries no terminal/non-terminal
   distinction; nothing in the type system prevents `PLACED` → `DELIVERED` transitions.
   Business rules are enforced by routes: `PLACED` = payment pending, `ACCEPTED` = payment
   verified by cashier; clients edit/cancel only in `PLACED`, waiters without restriction.
3. **`Order` mirrors the server read shape, not the write shape.** Readiness flags are
   snake_case (`are_food_ready`, `are_drinks_ready`) because they come straight from JSON;
   `useApi.updateOrderStatus` maps them from camelCase params. `Order` has no `status`
   field — the current status is only `last_status.status`. `order_number` is a required
   `string` that is `""` until cashier approval assigns the physical ticket. Its `table`
   is an optional `string`, and `waiter`, `customer_id`, `customer_name`, and
   `customer_whatsapp` are all optional, matching orders placed without a staff member or
   client record.
4. **`last_status.created_at` is an unvalidated `string`.** No `Date`, no ISO narrowing; any
   string from the server is accepted.
5. **`OrderToPlace` has asymmetric optionality.** `waiter`, `customer_id`, `customer_name`,
   `customer_whatsapp`, `table`, `order_number`, `food`, `drinks`, `extras`, and `comment`
   are optional; `payment_type` and `user_type` are required. `table` is a bare `string`
   (while the legacy `Table` entity is `{ number: number }`), so read and write shapes must
   not be conflated. `order_number` doubles as the visible identifier; `id` remains the
   technical key.
6. **`OrderDraft` is role-free and form-shaped.** Its `table` and `customer_name` are
   required strings (the form can hold `""`), its `food`/`drinks`/`extras` arrays are
   required, and it has no `waiter`, `customer_id`, `customer_whatsapp`, or `user_type`. It
   is not sent directly to the API: callers spread it into an `OrderToPlace` and add those
   fields.
7. **`UserType.Undefined = "undef"` is a member of the required `user_type` field.**
   TypeScript therefore permits `{ user_type: UserType.Undefined }` in `OrderToPlace`; nothing
   in this module (or in `useApi`) excludes it, so the sentinel can reach the server unless
   call sites filter it. Treat it as a client-side marker, never a valid role.
8. **`UserTypeByKey` is intentionally loose.** Its index signature claims every string maps to
   `UserType`, but unknown keys yield `undefined` at runtime and `Object.prototype` keys
   (`"toString"`) resolve to non-enum values. Callers must validate membership before use.
9. **`UserRole` and `UserType` are distinct vocabularies.** `UserRole.Manager` has no
   `UserType` counterpart; the session layout maps it to `UserType.Cashier`. Do not use them
   interchangeably.
10. **`customer_id` is a bearer identifier, not real authentication.** It is carried on
    `Order` / `OrderToPlace` and passed by client routes to `getClientOrder` /
    `cancelClientOrder` and `getOrders`, but the API adapter does not treat it as a credential.
11. **Runtime footprint is limited to the enums and lookup.** All other exports are erased at
    compile time; `UserType` / `UserRole` member names are the handles visible at runtime.
12. **`QuantityByItem` / `QuantityByExtra` key on object identity.** Because `Item` and
    `Extra` are object types, two structurally equal items are distinct `Map` keys — maps
    built from separate fetches do not merge.
13. **`Extra` has no `remaining`.** Extras are always available; the server type is a flat
    `{ id, name, price, icon? }` and `price = 0` means no charge.
14. **`is_active` marks soft-deleted catalog items.** `false` means the item is no longer
    offered for new orders but still appears on historical orders and in an order's edit
    picker (rendered as "(eliminado)", increment disabled). It is optional so responses
    cached before the backend added the column stay valid.

## Side Effects

None. Importing the module only constructs the `UserType` / `UserRole` enum objects and the
`UserTypeByKey` literal. No I/O, logging, or global mutation.

## Verification

```bash
cd /Users/facundochaud/projects/penapp && npx tsc --noEmit
```

Type-level checks rely on `strict: true` in `tsconfig.json`; there are no runtime assertions
for these declarations. `npm run lint` is intentionally not used here: the repository has
pre-existing lint errors unrelated to these files.
