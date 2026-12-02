import { useContext, useEffect } from "react";
import { ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";

import "@/css/global.css";
import { AlertContext, AlertContextType } from "@/app/_layout";
import { ClientContext, ClientContextType } from "@/contexts/ClientContext";
import { useApi } from "@/hooks/useApi";
import { useFocusRemount } from "@/hooks/useFocusRemount";
import { OrderDraft, UserType } from "@/types";
import { OrderEntryScreen } from "@/components/OrderTaking/OrderEntryScreen";

/** Ruta de creación del cliente: el pedido queda ligado a su customer_id. */
const ClientOrder = () => {
  const router = useRouter();
  const clientCtx = useContext(ClientContext) as ClientContextType;
  const { setAlertMessage, setOnDismiss } = useContext(
    AlertContext,
  ) as AlertContextType;
  const { placeOrder } = useApi();
  const { key, reset } = useFocusRemount();

  useEffect(() => {
    if (!clientCtx.loading && !clientCtx.client) router.replace("/");
  }, [clientCtx.loading, clientCtx.client, router]);

  if (clientCtx.loading) return <ActivityIndicator size="large" />;
  const client = clientCtx.client;
  if (!client) return null;

  const submitOrder = (draft: OrderDraft, headers?: Record<string, string>) =>
    placeOrder(
      {
        ...draft,
        customer_id: client.clientId,
        customer_whatsapp: client.whatsapp,
        user_type: UserType.Customer,
      },
      headers,
    );

  return (
    <OrderEntryScreen
      key={key}
      initialTable={client.table ?? ""}
      initialCustomerName={client.name}
      submitOrder={submitOrder}
      onPlaced={(orderId) => {
        setOnDismiss(() => router.navigate("/client/orders"));
        setAlertMessage(
          `Pedido #${orderId} realizado. Acercate a pagar a la caja.`,
        );
      }}
      onError={(message) => {
        setOnDismiss(null);
        setAlertMessage("Error: " + message);
      }}
      reset={reset}
    />
  );
};

export default ClientOrder;
