import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";

/**
 * Remount de una pantalla al enfocarse.
 *
 * Las pantallas de pedido se construyen con un `key`: al volver a entrar se
 * descarta el formulario anterior y se vuelven a cargar las queries. `reset`
 * permite además forzar el remount después de enviar/cancelar un pedido.
 */
export const useFocusRemount = () => {
  const [key, setKey] = useState<string>(() => Math.random().toString());

  const reset = useCallback(() => setKey(Math.random().toString()), []);

  useFocusEffect(
    useCallback(() => {
      reset();
    }, [reset]),
  );

  return { key, reset };
};
