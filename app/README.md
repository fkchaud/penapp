# app — Expo Router Application

Route tree, root providers and shared runtime state for PeñApp (Expo Router v4, React Native, react-native-paper, NativeWind, TanStack Query, axios).

## Overview

| File | Role |
| --- | --- |
| `_layout.tsx` | Provider stack, auth/waiter/user-type/alert contexts, axios interceptors, drawer and Snackbar. |
| `index.tsx` | Login de staff ("Entrar") y "Entrar como cliente"; redirige según la sesión hidratada. |
| `add_manual_order.tsx` | Pedido manual de Caja/Cocina; mantiene su propio formulario (comidas, bebidas y agregados), no usa los componentes compartidos de pedidos. |
| `waiter/` | Mozo: tomar pedido, lista y edición (rutas exclusivas). |
| `client/` | Cliente: hacer pedido, "Mis pedidos" y edición (rutas exclusivas). |
| `cashier/` | Caja: "Aprobar pago" / "Rechazar" sobre pedidos `PLACED`. |
| `chef/` | Cocina: iniciar preparación, marcar bebidas/comida listas, retirado. |
| `admin/` | Alta de staff, comidas, bebidas y agregados (solo manager). Los catálogos usan borrado lógico: "Desactivar" deja el ítem fuera de la toma de pedidos y "Reactivar" lo devuelve. El índice (`admin/index`) incluye "Limpiar todos los pedidos" (pedidos de prueba): confirmación con el conteo cargado y, al confirmar, `POST /api/orders/clear_all/`; no toca catálogo ni stock. |
| `display.tsx` | Pantalla TV (solo manager). |
| `logout.tsx` | Pantalla de confirmación previa al cierre de sesión de staff y de cliente; si es cliente muestra un cartel rojo en negrita advirtiendo que perderá sus pedidos. |

La app es un cliente liviano: las rutas leen/escriben por `penapp/hooks/useApi` (axios, base `/api/`) y reutilizan `penapp/components`. Ninguna pantalla habla directamente con el backend.

Semántica de negocio: `PLACED` = pedido tomado, pago pendiente; `ACCEPTED` = la caja verificó el pago, pedido pagado. El cliente puede editar/cancelar **solo** mientras `last_status.status === "PLACED"`; después de `ACCEPTED`/`REJECTED`/`CANCELED` no puede. El mozo edita y cancela sin esa restricción (la lista de mozo sí oculta "Cancelar" fuera de `PLACED`).

## Interface

### Routes (expo-router file routes)

| Path | File | Default export |
| --- | --- | --- |
| `/` | `index.tsx` | `Index` |
| `/display` | `display.tsx` | `DisplayScreen` |
| `/add_manual_order` | `add_manual_order.tsx` | `AddManualOrder` |
| `/cashier/orders` | `cashier/orders.tsx` | `CashierOrders` |
| `/chef/orders` | `chef/orders.tsx` | `ChefOrders` |
| `/waiter/take_order` | `waiter/take_order.tsx` | `TakeOrder` |
| `/waiter/orders` | `waiter/orders/index.tsx` | `Orders` |
| `/waiter/orders/[id]/edit` | `waiter/orders/[id]/edit.tsx` | `EditOrder` |
| `/client/order` | `client/order.tsx` | `ClientOrder` |
| `/client/orders` | `client/orders/index.tsx` | `ClientOrders` |
| `/client/orders/[id]/edit` | `client/orders/[id]/edit.tsx` | `ClientEditOrder` |
| `/admin`, `/admin/staff`, `/admin/foods`, `/admin/drinks`, `/admin/extras` | `admin/*` | — |
| `/logout` | `logout.tsx` | `Logout` |

### Module exports (`_layout.tsx`)

- `default RootLayout` — composición de providers.
- `AuthContext` / `AuthContextType` = `{ user, actingRole, setActingRole, login, logout, loading }`; `getAuthToken()` y `setAuthToken(t)` exponen el token al interceptor.
- `WaiterContext` / `WaiterContextType` = `{ waiter: Waiter | null, setWaiter, clearWaiter, loading }`.
- `UserTypeContext` / `UserTypeContextType` = `{ userType, setUserType }`.
- `AlertContext` / `AlertContextType` = `{ alertMessage, setAlertMessage, onDismiss, setOnDismiss }`.
- `ClientContext` / `ClientContextType` = `{ client, setClient, clearClient, loading }` (definido en `contexts/ClientContext.tsx`, que también exporta `ClientProvider` y el hook `useClient`).
- No exportados: `queryClient`, `WaiterProvider`, `AuthProvider`, `UserTypeProvider`, `AlertProvider`, `ClientProvider`, `MyDrawer`, `MyPortal`.

### Drawer registration (`MyDrawer`)

`<Drawer backBehavior="history">`. `role = auth?.actingRole ?? "undef"`, `show(r) = isManager || role === r` con `isManager = auth?.user?.role === "manager"`, e `isClient = !!clientCtx.client && !auth.user`.

| Screen | Label | Visibility |
| --- | --- | --- |
| `index` | Inicio | always |
| `cashier/orders` | Ver pedidos (Caja) | `show("cashier")` |
| `add_manual_order` | Agregar pedido | `show("cashier") || show("chef")` |
| `chef/orders` | Ver pedidos (Cocina) | `show("chef")` |
| `waiter/orders/index` | Ver pedidos | `show("waiter") && !!waiter && !isClient` |
| `waiter/take_order` | Tomar pedido | `show("waiter") && !!waiter && !isClient` |
| `client/orders/index` | Mis pedidos | `isClient` |
| `client/order` | Hacer pedido | `isClient` |
| `admin/index` | Admin | `isManager` |
| `display` | Pantalla TV | `isManager` |
| `logout` | Cerrar sesión | always |
| `waiter/orders/[id]/edit`, `client/orders/[id]/edit`, `admin/staff`, `admin/foods`, `admin/drinks`, `admin/extras` | — | hidden (`drawerItemStyle.display = "none"`) |

Las pantallas de edición están ocultas en el drawer; se alcanzan por navegación desde las listas.

### Contexts and persistence

| Context | Storage | Contract |
| --- | --- | --- |
| `ClientContext` | `client_id`, `client_name`, `client_table`, `client_whatsapp` (`AsyncStorage` de `expo-sqlite/kv-store`) | `loading` arranca `true` y se pone `false` en el `finally` de la lectura. `setClient` persiste; `clearClient` borra las cuatro claves. |
| `WaiterContext` | `waiter_obj` | `loading` arranca `true` y se pone `false` en el `finally`. Solo acepta objetos con `name: string`; un valor inválido se descarta y se elimina del storage. |
| `AuthContext` | `auth_token`, `auth_user` | `loading` arranca `true` y se pone `false` en el `finally`. El token se guarda en una variable de módulo y el interceptor de request agrega `Authorization: Bearer <token>`; un 401 llama a `logout()`. |

`UserTypeContext` no se persiste: se deriva de `auth.actingRole` (`waiter → Waiter`, `cashier → Cashier`, `chef → Chef`, `manager → Cashier`). Es metadatos del payload de pedidos, **no** la fuente de permisos; las rutas se guardan con `AuthContext`/`Client`/`Waiter` y el drawer con `show()` / `isClient`.

Los guards esperan `loading === false` antes de redirigir. El efecto de exclusividad de `_layout.tsx` corre cuando hay un `user` de staff y cliente/mozo ya terminaron de hidratarse: llama `clearClient()` y, si el rol no es waiter/manager, `clearWaiter()`. `login()` limpia el cliente, hidrata el mozo por nombre vía `getWaiters()` para waiter/manager y limpia el mozo para los demás roles. `logout()` llama `clearWaiter()` (además, al confirmar en `/logout`, se llama `clearClient()`). "Entrar como cliente" genera un `clientId` (`crypto.randomUUID()` con fallback) y llama `clearWaiter()`.

`index.tsx` espera `auth.loading || clientCtx.loading` (muestra "Cargando..."), luego: staff waiter → `/waiter/take_order`, chef → `/chef/orders`, cashier/manager → `/cashier/orders`, cliente → `/client/order`; sin sesión carga `getStaff()` para el login.

### React Query keys used in this tree

- `["foods"]`, `["drinks"]`, `["extras"]` — catálogos activos (pedido manual y, vía componentes compartidos, crear/editar pedido). `admin/extras` usa `["extras", "admin"]` para traer también los inactivos sin contaminar la cache de la toma de pedidos.
- `["orders", getOrderParams]` — listas (`OrderListing`); `["orders", "admin-count"]` — conteo de pedidos cargados en el índice de Admin (se invalida con el prefijo `["orders"]` tras limpiar).
- `["order", id]` — edición de mozo; `["client_order", id]` — edición de cliente.
- Root `QueryClient`: `staleTime: 1000 * 60 * 5`, `retry: 1`; sin `refetchInterval` global. `OrderListing` consulta cada 10 s solo mientras la pantalla está enfocada; las pantallas compartidas de pedido no usan `enabled: isFocused` (invalida catálogos al enfocarse).

### API endpoints reached from this subtree

`GET /api/staff/`, `POST /api/auth/login/`, `GET /api/waiters/`, `GET /api/foods/`, `GET /api/drinks/`, `GET /api/extras/`, `GET /api/orders/` (+ `?waiter=`, `?customer_id=`, `?status=`), `GET /api/orders/<id>/`, `GET /api/orders/<id>/?customer_id=`, `POST /api/place_order/`, `PUT /api/orders/<id>/`, `POST /api/orders/<id>/cancel/`, `POST /api/orders/<id>/update_status`, `POST /api/orders/clear_all/` (solo manager, desde Admin).

`Idempotency-Key` lo envían `placeOrder`, `updateOrder` (PUT) y `cancelClientOrder` (POST `/cancel/`). Los botones de estado de `OrderListing` no envían esa cabecera.

## Invariants

- Orden de providers: `QueryClientProvider` → `ClientProvider` → `WaiterProvider` → `AuthProvider` (con `InterceptorRegistrar`) → `AlertProvider` → `PaperProvider(theme=Theme)` → `GestureHandlerRootView` → `MyDrawer` + `MyPortal`.
- `customer_id` es un identificador tipo bearer persistido en el dispositivo, no autenticación real: `getClientOrder` lo envía como query param y `cancelClientOrder`/`updateOrder` en el body. Quien lo conozca puede leer/modificar/cancelar esos pedidos; la app no verifica identidad. Limitación conocida.
- Staff y cliente son excluyentes en el mismo dispositivo: login de staff y "Entrar como cliente" limpian el contexto opuesto; si al hidratarse existe token de staff, el efecto de exclusividad hace lo mismo (espera a que `clientCtx.loading` y `waiterCtx.loading` sean `false`).
- Los guards de `/waiter/*` usan `WaiterContext`; los de `/client/*` usan `ClientContext`. Ninguno consulta `UserTypeContext` para decidir permisos.
- `UserTypeByKey` ya no se usa como selector de roles en el inicio; el inicio ofrece formulario de cliente + login con PIN.
- `add_manual_order` exige método de pago (`buildOrder` lanza `"Selecciona un método de pago"`); el botón solo se habilita con `totalPrice > 0 && !!customerName`. No requiere mozo y adjunta `table` solo si hay valor. El número de talonario (`order_number`) es opcional: se sugiere el último ingresado por el cajero +1 y el modal de confirmación avisa (sin bloquear) si se deja vacío. El `OrderToPlace` solo incluye `order_number` cuando no está vacío.
- `TableTopBar` expone `currentTable`/`setCurrentTable` y, solo para el alta manual, `orderNumber`/`setOrderNumber` junto al campo de mesa. No existen `autoCurrentTable` ni `forceAllTables`, ni store de mesas.
- Las pantallas de crear/editar pedido comparten `useOrderForm`, `useFocusRemount` y `components/OrderTaking/{OrderFormView,OrderEntryScreen,OrderEditScreen,CancelOrderModal}`. Las rutas solo aportan guards, las callbacks con el rol y navegación/Snackbar.
- `OrderEditScreen` hidrata `customerName` desde `order.customer_name` y envía `customer_name` en el draft; usa claves de idempotencia separadas para guardar y cancelar, regeneradas antes de cada operación.
- La lista del cliente usa `components/ClientOrders/ClientOrderListing.tsx`: una columna de tarjetas grandes, sin masonry ni modal de detalle, con acciones `Editar`/`Cancelar` en la tarjeta sólo para `PLACED`. `OrderListing`/`OrderMasonry` siguen siendo exclusivos de las vistas de staff.
- `alertMessage` no vacío es la única condición de visibilidad del Snackbar; al descartarlo se limpian mensaje y callback y luego se invoca el callback guardado.

## Side Effects

- Storage: claves `client_*`, `waiter_obj`, `auth_token`/`auth_user`, `last_order_number:<staff name>`; `logout` y la confirmación de `/logout` limpian las correspondientes (la memoria del talonario persiste); el interceptor de respuesta fuerza logout en 401.
- HTTP: catálogos y mutaciones de pedidos desde las rutas de pedido; listas polled cada 10 s por `OrderListing` solo enfocada; cambios de estado desde las pantallas de caja/cocina/mozo; `getStaff()` en el inicio sin sesión.
- Cache: invalidación de `["foods"]`/`["drinks"]`/`["extras"]` desde las pantallas de pedido; `["orders"]` desde `OrderListing` y desde la cancelación del cliente; la edición invalida su propia query (`["order", id]` o `["client_order", id]`) y los catálogos.
- Navigation: `router.replace` en los guards y en `index.tsx`; `router.navigate` hacia las listas, edición, pedido manual y cierre de sesión.
- UI feedback: Snackbar (`"Comanda enviada: #id"`, `"Pedido #id realizado. Acercate a pagar a la caja."`, `"Comanda enviada"`, `"Pedido actualizado"`, `"Pedido cancelado"`, `"Comanda anulada"`, `"Error: …"`); errores también van a `console.error`.

## Verification

```bash
cd /Users/facundochaud/projects/penapp
npx tsc --noEmit
```

`npm test` ejecuta `jest --watchAll`, pero no hay archivos de test/spec en el repositorio. `npm run lint` (`expo lint`) tiene errores preexistentes: no se usa como verificación de estos documentos. El alias `@/*` apunta a la raíz del proyecto.

## Child Contracts

- [Mozo](./waiter/README.md) — tomar pedido, lista y edición.
- [Cliente](./client/README.md) — hacer pedido, "Mis pedidos" y edición con restricción `PLACED`.
- [Caja](./cashier/README.md) — aprobar pago / rechazar pedidos `PLACED`.
- [Cocina](./chef/README.md) — preparación, bebidas/comida listas y retiro.
