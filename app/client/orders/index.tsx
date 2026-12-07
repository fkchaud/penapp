import React, { useCallback, useContext, useEffect, useState } from "react";
import { ActivityIndicator } from "react-native";
import { Button } from "@/components/Button";
import { useRouter } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import "@/css/global.css";
import { AlertContext, AlertContextType } from "@/app/_layout";
import { ClientContext, ClientContextType } from "@/contexts/ClientContext";
import { CancelOrderModal } from "@/components/OrderTaking/CancelOrderModal";
import { OrderListing } from "@/components/OrderListing";
import { useApi } from "@/hooks/useApi";
import { useIdemKey } from "@/hooks/useIdemKey";
import { Order } from "@/types";

/** “Mis pedidos”: sólo el cliente y sólo acciones sobre pedidos PLACED. */
const ClientOrders = () => {
  const router = useRouter();
  const clientCtx = useContext(ClientContext) as ClientContextType;
  const { setAlertMessage, setOnDismiss } = useContext(
    AlertContext,
  ) as AlertContextType;
  const { cancelClientOrder } = useApi();
  const queryClient = useQueryClient();
  const { idemKey, regenerateKey } = useIdemKey();
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);

  useEffect(() => {
    if (!clientCtx.loading && !clientCtx.client) router.replace("/");
  }, [clientCtx.loading, clientCtx.client, router]);

  const cancelMutation = useMutation({
    mutationFn: () => {
      const client = clientCtx.client;
      if (!client || !orderToCancel) throw new Error("Pedido no disponible");
      return cancelClientOrder(orderToCancel.id, client.clientId, {
        "Idempotency-Key": idemKey.current ?? "",
      });
    },
    onSuccess: () => {
      setOrderToCancel(null);
      regenerateKey();
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      setOnDismiss(null);
      setAlertMessage("Pedido cancelado");
    },
    onError: (error: unknown) => {
      setOrderToCancel(null);
      regenerateKey();
      setOnDismiss(null);
      setAlertMessage(
        "Error: " + (error instanceof Error ? error.message : String(error)),
      );
    },
  });

  const getActions = useCallback(
    (order: Order | null, onActionClose: () => void) => {
      if (!order || order.last_status.status !== "PLACED") return [];
      return [
        <Button
          key="edit"
          onPress={() => {
            router.navigate({
              pathname: "/client/orders/[id]/edit",
              params: { id: order.id },
            });
            onActionClose();
          }}
        >
          Editar
        </Button>,
        <Button
          key="cancel"
          onPress={() => {
            onActionClose();
            setOrderToCancel(order);
          }}
        >
          Cancelar
        </Button>,
      ];
    },
    [router],
  );

  const additionalMessage = useCallback((order: Order) => {
    if (order.last_status.status === "PLACED")
      return "Acercate a pagar a la caja";
    if (order.last_status.status === "ACCEPTED") return "Pago confirmado";
    return undefined;
  }, []);

  if (clientCtx.loading) return <ActivityIndicator size="large" />;
  if (!clientCtx.client) return null;

  return (
    <>
      <OrderListing
        beforeComponent={
          <Button
            mode="contained"
            onPress={() => router.navigate("/client/order")}
          >
            Hacer pedido
          </Button>
        }
        orderActionsBuilder={getActions}
        activeOrderStatuses={["PLACED", "ACCEPTED", "PREPARING", "PREPARED", "PICKED_UP"]}
        inactiveOrderStatuses={["REJECTED", "DELIVERED", "CANCELED"]}
        getOrderParams={{ customer_id: clientCtx.client.clientId }}
        additionalMessage={additionalMessage}
      />
      <CancelOrderModal
        visible={!!orderToCancel}
        onDismiss={() => setOrderToCancel(null)}
        onConfirm={() => cancelMutation.mutate()}
        isLoading={cancelMutation.isPending}
      />
    </>
  );
};

export default ClientOrders;
