import { useCallback, useContext } from "react";

import { AuthContext, AuthContextType } from "@/app/_layout";
import { AsyncStorage } from "@/storage";

const LAST_ORDER_NUMBER_PREFIX = "last_order_number";

const storageKey = (staffName?: string) =>
  `${LAST_ORDER_NUMBER_PREFIX}:${staffName || "staff"}`;

/**
 * Incrementa el tramo numérico final conservando prefijo y padding:
 * `"A-0007"` → `"A-0008"`, `"12"` → `"13"`. Si no hay dígitos, devuelve el
 * valor tal cual (no se puede inferir una secuencia).
 */
export const incrementOrderNumber = (value: string): string => {
  const trimmed = value.trim();
  const match = trimmed.match(/^(.*?)(\d+)(\D*)$/);
  if (!match) return trimmed;

  const [, prefix, digits, suffix] = match;
  const next = (Number(digits) + 1).toString().padStart(digits.length, "0");
  return `${prefix}${next}${suffix}`;
};

/**
 * Recuerda el último número de talonario ingresado por el cajero logueado y
 * sugiere el siguiente. La primera vez no hay valor previo → sugerencia vacía.
 */
export const useOrderNumberMemory = () => {
  const auth = useContext(AuthContext) as AuthContextType | null;
  const key = storageKey(auth?.user?.name);

  const getSuggestedOrderNumber = useCallback(async (): Promise<string> => {
    const last = await AsyncStorage.getItem(key);
    return last ? incrementOrderNumber(last) : "";
  }, [key]);

  const rememberOrderNumber = useCallback(
    async (value: string): Promise<void> => {
      const trimmed = value.trim();
      if (trimmed) await AsyncStorage.setItem(key, trimmed);
    },
    [key],
  );

  return { getSuggestedOrderNumber, rememberOrderNumber };
};
