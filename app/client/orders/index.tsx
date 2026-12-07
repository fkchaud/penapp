import React, { useCallback, useContext, useEffect, useState } from "react";
import { ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import "@/css/global.css";
import { AlertContext, AlertContextType } from "@/app/_layout";
import { ClientContext, ClientContextType } from "@/contexts/ClientContext";
import { CancelOrderModal } from "@/components/OrderTaking/CancelOrderModal";
import { ClientOrderListing } from "@/components/ClientOrders/ClientOrderListing";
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

  const handleCreate = useCallback(
    () => router.navigate("/client/order"),
    [router],
  );

  const handleEdit = useCallback(
    (order: Order) => {
      router.navigate({
        pathname: "/client/orders/[id]/edit",
        params: { id: order.id },
      });
    },
    [router],
  );

  const handleCancel = useCallback(
    (order: Order) => setOrderToCancel(order),
    [],
  );

  if (clientCtx.loading) return <ActivityIndicator size="large" />;
  if (!clientCtx.client) return null;

  return (
    <>
      <ClientOrderListing
        customerId={clientCtx.client.clientId}
        onCreateOrder={handleCreate}
        onEditOrder={handleEdit}
        onCancelOrder={handleCancel}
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
