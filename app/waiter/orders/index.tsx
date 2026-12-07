import React, { useContext, useEffect } from "react";
import { ActivityIndicator } from "react-native";
import { Button } from "@/components/Button";
import { useRouter } from "expo-router";
import { useMutation } from "@tanstack/react-query";

import { WaiterContext, WaiterContextType } from "@/app/_layout";
import { OrderListing } from "@/components/OrderListing";
import { useApi } from "@/hooks/useApi";
import { Order, OrderStatus } from "@/types";
import "@/css/global.css";

const OrderStatusActionButton = ({
  key,
  text,
  order,
  targetStatus,
  onFinishAction,
}: {
  key: string;
  text: string;
  order: Order;
  targetStatus: OrderStatus;
  onFinishAction: () => void;
}) => {
  const { updateOrderStatus } = useApi();

  const updateOrderStatusMutation = useMutation({
    mutationFn: ({
      order,
      orderStatus,
    }: {
      order: Order;
      orderStatus: OrderStatus;
    }) => updateOrderStatus({ orderId: order.id, orderStatus: orderStatus }),
    onSuccess: onFinishAction,
    onError: (error: unknown) => {
      console.error(error);
      onFinishAction();
    },
  });

  return (
    <Button
      key={key}
      mode="contained"
      onPress={() =>
        updateOrderStatusMutation.mutate({
          order: order,
          orderStatus: targetStatus,
        })
      }
      loading={updateOrderStatusMutation.isPending}
      disabled={updateOrderStatusMutation.isPending}
    >
      {text}
    </Button>
  );
};

const Orders = () => {
  const router = useRouter();
  const { waiter, loading } = useContext(WaiterContext) as WaiterContextType;

  useEffect(() => {
    if (!loading && !waiter) router.replace("/");
  }, [loading, waiter, router]);

  const getActions = (
    order: Order | null,
    onActionClose: () => void,
    onActionRefresh: (order: Order) => void,
  ) => {
    if (!order) return [];
    if (["REJECTED", "DELIVERED", "CANCELED"].includes(order.last_status.status)) return [];

    const actions: React.ReactNode[] = [
      <Button
        mode="contained"
        key="edit"
        onPress={() => {
          router.navigate({
            pathname: "/waiter/orders/[id]/edit",
            params: { id: order.id },
          });
          onActionClose();
        }}
      >
        Editar
      </Button>,
    ];
    if (order.last_status.status === "PLACED") {
      actions.push(
        <OrderStatusActionButton
          key="cancel"
          order={order}
          onFinishAction={onActionClose}
          targetStatus="CANCELED"
          text="Cancelar"
        />,
      );
    }
    actions.push(
      <OrderStatusActionButton
        key="delivered"
        order={order}
        onFinishAction={onActionClose}
        targetStatus="DELIVERED"
        text="Entregado"
      />,
    );

    return actions;
  };

  if (loading) return <ActivityIndicator size="large" />;
  if (!waiter) return null;

  return (
    <OrderListing
      beforeComponent={
        <Button
          mode="contained"
          onPress={() => router.navigate("/waiter/take_order")}
        >
          Tomar pedido
        </Button>
      }
      orderActionsBuilder={getActions}
      activeOrderStatuses={[
        "PLACED",
        "ACCEPTED",
        "PREPARING",
        "PREPARED",
        "PICKED_UP",
      ]}
      inactiveOrderStatuses={["REJECTED", "DELIVERED", "CANCELED"]}
      getOrderParams={{ waiter: waiter.name }}
    />
  );
};

export default Orders;
