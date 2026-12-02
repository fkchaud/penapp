import { useCallback, useContext, useEffect } from "react";
import { ActivityIndicator } from "react-native";
import { router, useLocalSearchParams } from "expo-router";

import "@/css/global.css";
import { AlertContext, AlertContextType } from "@/app/_layout";
import { ClientContext, ClientContextType } from "@/contexts/ClientContext";
import { useApi } from "@/hooks/useApi";
import { useFocusRemount } from "@/hooks/useFocusRemount";
import { Order, OrderDraft, UserType } from "@/types";
import { OrderEditScreen } from "@/components/OrderTaking/OrderEditScreen";

const QUERY_KEY = ["client_order"] as const;
const PLACED_ONLY = (order: Order) => order.last_status.status === "PLACED";

/**
 * Edición del cliente. `canEdit`/`canCancel` exigen `PLACED`: después de que
 * Caja acepta (y verifica el pago) el pedido queda firme.
 */
const ClientEditOrder = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const clientCtx = useContext(ClientContext) as ClientContextType;
  const { setAlertMessage, setOnDismiss } = useContext(
    AlertContext,
  ) as AlertContextType;
  const { getClientOrder, updateOrder, cancelClientOrder } = useApi();
  const { key } = useFocusRemount();

  useEffect(() => {
    if (!clientCtx.loading && !clientCtx.client) router.replace("/");
  }, [clientCtx.loading, clientCtx.client]);

  const loadOrder = useCallback(() => {
    const client = clientCtx.client;
    if (!client) throw new Error("Cliente no disponible");
    return getClientOrder(id, client.clientId);
  }, [getClientOrder, id, clientCtx.client]);

  const saveOrder = useCallback(
    (draft: OrderDraft, headers?: Record<string, string>) => {
      const client = clientCtx.client;
      if (!client) throw new Error("Cliente no disponible");
      return updateOrder(
        id,
        {
          ...draft,
          customer_id: client.clientId,
          customer_name: draft.customer_name || client.name,
          user_type: UserType.Customer,
        },
        headers,
      );
    },
    [id, updateOrder, clientCtx.client],
  );

  const cancelOrder = useCallback(
    (headers?: Record<string, string>) => {
      const client = clientCtx.client;
      if (!client) throw new Error("Cliente no disponible");
      return cancelClientOrder(id, client.clientId, headers);
    },
    [id, cancelClientOrder, clientCtx.client],
  );

  const goToList = useCallback(
    (message: string) => {
      setOnDismiss(() => router.navigate("/client/orders"));
      setAlertMessage(message);
    },
    [setOnDismiss, setAlertMessage],
  );
  const onSaved = useCallback(
    () => goToList("Pedido actualizado"),
    [goToList],
  );
  const onCanceled = useCallback(
    () => goToList("Pedido cancelado"),
    [goToList],
  );
  const onNotEditable = useCallback(
    () => goToList("El pedido ya fue aceptado/pagado y no se puede modificar"),
    [goToList],
  );
  const onError = useCallback(
    (message: string) => {
      setOnDismiss(null);
      setAlertMessage("Error: " + message);
    },
    [setOnDismiss, setAlertMessage],
  );

  if (clientCtx.loading) return <ActivityIndicator size="large" />;
  if (!clientCtx.client) return null;
  if (!id) return null;

  return (
    <OrderEditScreen
      key={key}
      orderId={id}
      queryKey={QUERY_KEY}
      loadOrder={loadOrder}
      saveOrder={saveOrder}
      cancelOrder={cancelOrder}
      canEdit={PLACED_ONLY}
      canCancel={PLACED_ONLY}
      onSaved={onSaved}
      onCanceled={onCanceled}
      onNotEditable={onNotEditable}
      onError={onError}
    />
  );
};

export default ClientEditOrder;
