import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { TextInput } from "react-native-paper";
import { Button } from "@/components/Button";
import { useRouter } from "expo-router";

import { OrderListing } from "@/components/OrderListing";
import { useApi } from "@/hooks/useApi";
import { useOrderNumberMemory } from "@/hooks/useOrderNumberMemory";
import { Order } from "@/types";
import { useMutation } from "@tanstack/react-query";

/**
 * Acciones de caja sobre un pedido `PLACED`: el cajero ingresa el número del
 * talonario físico y recién ahí aprueba o rechaza. El número es opcional; si
 * se deja vacío se muestra un aviso pero la aprobación continúa.
 */
const CashierOrderActions = ({
  order,
  onFinishAction,
}: {
  order: Order;
  onFinishAction: () => void;
}) => {
  const { updateOrderStatus } = useApi();
  const { getSuggestedOrderNumber, rememberOrderNumber } = useOrderNumberMemory();
  const [orderNumber, setOrderNumber] = useState(order.order_number || "");

  useEffect(() => {
    if (order.order_number) return;

    let active = true;
    getSuggestedOrderNumber().then((suggested) => {
      // No pisar lo que el cajero ya haya escrito mientras cargaba el storage.
      if (active) setOrderNumber((current) => current || suggested);
    });
    return () => {
      active = false;
    };
  }, [order.order_number, getSuggestedOrderNumber]);

  const approveMutation = useMutation({
    mutationFn: () =>
      updateOrderStatus({
        orderId: order.id,
        orderStatus: "ACCEPTED",
        orderNumber: orderNumber.trim(),
      }),
    onSuccess: async () => {
      await rememberOrderNumber(orderNumber);
      onFinishAction();
    },
    onError: (error: unknown) => {
      console.error(error);
      onFinishAction();
    },
  });

  const rejectMutation = useMutation({
    mutationFn: () =>
      updateOrderStatus({ orderId: order.id, orderStatus: "REJECTED" }),
    onSuccess: onFinishAction,
    onError: (error: unknown) => {
      console.error(error);
      onFinishAction();
    },
  });

  const isBusy = approveMutation.isPending || rejectMutation.isPending;
  const hasOrderNumber = !!orderNumber.trim();

  return (
    <View>
      <TextInput
        mode="outlined"
        label="Nº de pedido (opcional)"
        value={orderNumber}
        onChangeText={setOrderNumber}
        style={{ marginBottom: 2, backgroundColor: "white" }}
      />
      {!hasOrderNumber && (
        <Text className={"text-red-700 text-sm mb-2"}>
          Sin número de pedido: se aprobará igual. Verificá si te olvidaste de
          ingresarlo.
        </Text>
      )}
      <Button
        mode="contained"
        onPress={() => approveMutation.mutate()}
        loading={approveMutation.isPending}
        disabled={isBusy}
      >
        Aprobar pago
      </Button>
      <Button
        mode="contained"
        onPress={() => rejectMutation.mutate()}
        loading={rejectMutation.isPending}
        disabled={isBusy}
      >
        Rechazar
      </Button>
    </View>
  );
};

const CashierOrders = () => {
  const router = useRouter();

  const getActions = (order: Order | null, onActionClose: () => void) => {
    if (!order || order.last_status?.status !== "PLACED") return [];

    return [
      <CashierOrderActions
        key={`cashier-actions-${order.id}`}
        order={order}
        onFinishAction={onActionClose}
      />,
    ];
  };

  return (
    <OrderListing
      orderActionsBuilder={getActions}
      activeOrderStatuses={["PLACED"]}
      inactiveOrderStatuses={[
        "ACCEPTED",
        "PREPARING",
        "PREPARED",
        "PICKED_UP",
        "REJECTED",
        "DELIVERED",
      ]}
      beforeComponent={
        <Button
          mode={"contained"}
          onPress={() => router.navigate("/add_manual_order")}
        >
          Agregar pedido
        </Button>
      }
    />
  );
};

export default CashierOrders;
