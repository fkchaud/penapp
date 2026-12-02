import { useCallback, useContext, useEffect } from "react";
import { ActivityIndicator } from "react-native";
import { router, useLocalSearchParams } from "expo-router";

import "@/css/global.css";
import {
  AlertContext,
  AlertContextType,
  UserTypeContext,
  UserTypeContextType,
  WaiterContext,
  WaiterContextType,
} from "@/app/_layout";
import { useApi } from "@/hooks/useApi";
import { useFocusRemount } from "@/hooks/useFocusRemount";
import { OrderDraft } from "@/types";
import { OrderEditScreen } from "@/components/OrderTaking/OrderEditScreen";

const QUERY_KEY = ["order"] as const;

/** El mozo puede editar y cancelar sus pedidos sin restricción de estado. */
const EditOrder = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userType } = useContext(UserTypeContext) as UserTypeContextType;
  const { waiter, loading } = useContext(WaiterContext) as WaiterContextType;
  const { setAlertMessage, setOnDismiss } = useContext(
    AlertContext,
  ) as AlertContextType;
  const { getOrder, updateOrder, updateOrderStatus } = useApi();
  const { key } = useFocusRemount();

  useEffect(() => {
    if (!loading && !waiter) router.replace("/");
  }, [loading, waiter]);

  const loadOrder = useCallback(() => getOrder(id), [getOrder, id]);
  const saveOrder = useCallback(
    (draft: OrderDraft, headers?: Record<string, string>) =>
      updateOrder(
        id,
        { ...draft, waiter: waiter?.name, user_type: userType },
        headers,
      ),
    [id, updateOrder, waiter?.name, userType],
  );
  const cancelOrder = useCallback(
    (headers?: Record<string, string>) =>
      updateOrderStatus(
        { orderId: id, orderStatus: "CANCELED" },
        headers,
      ),
    [id, updateOrderStatus],
  );
  const canEdit = useCallback(() => true, []);
  const canCancel = useCallback(() => true, []);
  const onSaved = useCallback(() => {
    setOnDismiss(() => router.navigate("/waiter/orders"));
    setAlertMessage("Comanda enviada");
  }, [setOnDismiss, setAlertMessage]);
  const onCanceled = useCallback(() => {
    setOnDismiss(() => router.navigate("/waiter/orders"));
    setAlertMessage("Comanda anulada");
  }, [setOnDismiss, setAlertMessage]);
  const onError = useCallback(
    (message: string) => {
      setOnDismiss(null);
      setAlertMessage("Error: " + message);
    },
    [setOnDismiss, setAlertMessage],
  );
  const onNotEditable = useCallback(() => {}, []);

  if (loading) return <ActivityIndicator size="large" />;
  if (!waiter) return null;
  if (!id) return null;

  return (
    <OrderEditScreen
      key={key}
      orderId={id}
      queryKey={QUERY_KEY}
      loadOrder={loadOrder}
      saveOrder={saveOrder}
      cancelOrder={cancelOrder}
      canEdit={canEdit}
      canCancel={canCancel}
      onSaved={onSaved}
      onCanceled={onCanceled}
      onNotEditable={onNotEditable}
      onError={onError}
    />
  );
};

export default EditOrder;
