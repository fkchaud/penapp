# AGENTS.md — penapp (frontend)

Antes de explorar código, leer `README.md` (blueprint) y los README de cada subcarpeta: son el índice de `app/`, `components/`, `hooks/`, `types/`, etc.

## Stack y propósito

App Expo/React Native (build web) para comandas de una peña. Tres roles: mozo, caja, cocina. Consume `../penapi` vía rutas relativas `/api/`. Expo SDK 52, RN 0.76, Expo Router 4, TypeScript strict, react-native-paper (MD3), NativeWind, @tanstack/react-query.

## Comandos

```bash
npx tsc --noEmit        # typecheck
npm run lint           # eslint
npx expo export -p web  # build de producción (sirve nginx)
```

## Dónde vive cada cosa

- `app/` — pantallas (Expo Router); `app/_layout.tsx` monta providers e interceptors.
- `components/` — UI presentacional.
- `hooks/useApi.ts` — único adapter HTTP; `hooks/useIdemKey.ts` — idempotencia.
- `contexts/` — estado global (Waiter, Auth/User, Alert).
- `types/` — modelo de dominio compartido; `utils/tables.ts` — mesas/pseudo-mesas.

## Invariantes que no se rompen

- **`serviceUrl = "/api/"` relativo.** Solo funciona servida por el mismo origen que la API (nginx); no hay `EXPO_PUBLIC_API_URL`.
- **Solo la primera página.** El backend pagina con `PAGE_SIZE = 2000`; `getAny` lee `response.data.results`.
- **El rol viene del token**, no del body; `UserType` solo muestra/oculta pantallas.
- **Stock por polling cada 10 s**, solo con la pantalla enfocada (el drawer mantiene pantallas montadas); no hay push.
- **Mesas 101/102/103 son pseudo-mesas de voucher** (`Mozo`, `Art.`, `Semi.`).
- **Borrado lógico de catálogo.** `DELETE` de comidas/bebidas/agregados sólo
  pone `is_active=false`: la toma de pedidos usa las listas activas, los pedidos
  históricos siguen mostrando la línea con "(eliminado)" y la edición conserva
  la línea ya cargada (sin poder sumar más). No hay borrado físico.

## No tocar

`node_modules/`, `dist/`, `.expo/`, `package-lock.json`, `expo-env.d.ts`, `nativewind-env.d.ts` (generados).

## Convenciones

- TypeScript strict, alias `@/*` (ver `tsconfig.json`).
- Todo acceso HTTP pasa por `hooks/useApi.ts`; no crear clientes axios paralelos.
- Datos del servidor con react-query (staleTime 5 min, retry 1), no en Context.
