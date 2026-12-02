import { useContext, useEffect } from "react";
import { ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";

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
import { OrderEntryScreen } from "@/components/OrderTaking/OrderEntryScreen";

const TakeOrder = () => {
  const router = useRouter();
  const { userType } = useContext(UserTypeContext) as UserTypeContextType;
  const { waiter, loading } = useContext(WaiterContext) as WaiterContextType;
  const { setAlertMessage, setOnDismiss } = useContext(
    AlertContext,
  ) as AlertContextType;
  const { placeOrder } = useApi();
  const { key, reset } = useFocusRemount();

  useEffect(() => {
    console.log(`running useEffect for loading (${loading}) & waiter (${waiter})`)
    if (!loading && !waiter) router.replace("/");
  }, [loading, waiter, router]);

  if (loading) return <ActivityIndicator size="large" />;
  if (!waiter) return null;

  const submitOrder = (draft: OrderDraft, headers?: Record<string, string>) =>
    placeOrder(
      { ...draft, waiter: waiter.name, user_type: userType },
      headers,
    );

  return (
    <OrderEntryScreen
      key={key}
      submitOrder={submitOrder}
      onPlaced={(orderId) => {
        setOnDismiss(() => router.navigate("/waiter/orders"));
        setAlertMessage(`Comanda enviada: #${orderId}`);
      }}
      onError={(message) => {
        setOnDismiss(null);
        setAlertMessage("Error: " + message);
      }}
      reset={reset}
    />
  );
};

export default TakeOrder;
