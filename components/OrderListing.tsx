import {
  Modal,
  Pressable,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { ActivityIndicator, Icon } from "react-native-paper";
import { Button } from "@/components/Button";
import OrderMasonry from "@/components/OrderMasonry";
import { Order, OrderStatus } from "@/types";
import React, {useEffect, useState} from "react";
import { GetOrdersParams, useApi } from "@/hooks/useApi";
import { useIsFocused } from "expo-router";
import { OrderCard } from "@/components/OrderCard";
import { useQuery, useQueryClient } from "@tanstack/react-query";

export type OrderActionsBuilder = (
  order: Order | null,
  onActionClose: () => void,
  onActionRefresh: (order: Order) => void,
) => React.ReactNode;
type OrderListingProps = {
  beforeComponent?: React.ReactNode;
  activeOrderStatuses: OrderStatus[];
  inactiveOrderStatuses: OrderStatus[];
  getOrderParams?: GetOrdersParams;
  orderActionsBuilder: OrderActionsBuilder;
};
export const OrderListing = ({
  beforeComponent,
  activeOrderStatuses,
  inactiveOrderStatuses,
  getOrderParams,
  orderActionsBuilder,
}: OrderListingProps) => {
  const isFocused = useIsFocused();
  const queryClient = useQueryClient();
  const { width } = useWindowDimensions();

  const { getOrders } = useApi();
  const { data: orders } = useQuery({
    queryKey: ["orders", getOrderParams],
    queryFn: async () => getOrders(getOrderParams),
    refetchInterval: isFocused ? 10000 : false,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });
  const invalidateOrders = () =>
    queryClient.invalidateQueries({ queryKey: ["orders"] });

  const [hideInactive, setHideInactive] = useState(true);
  // Guardamos sólo el id: el objeto se deriva del query en cada render, así el
  // modal sigue los cambios del polling sin un effect que haga setState.
  const [currentOrderId, setCurrentOrderId] = useState<Order["id"] | null>(null);
  const currentOrder =
    orders?.find((order) => order.id === currentOrderId) ?? null;

  useEffect(() => {
    if (!isFocused) return;
    invalidateOrders();
  }, [isFocused]);

  const arrowIcon = hideInactive ? "chevron-up" : "chevron-down";

  if (!orders) {
    return <ActivityIndicator size="large" />;
  }

  const filterOrders = (statuses: OrderStatus[]) =>
    orders.filter((o) => statuses.includes(o.last_status.status));

  const activeOrders = () => filterOrders(activeOrderStatuses);
  const inactiveOrders = () => filterOrders(inactiveOrderStatuses);

  const onActionClose = () => {
    setCurrentOrderId(null);
    invalidateOrders();
  };
  const onActionRefresh = () => {
    invalidateOrders();
  };

  const cardScale = () => {
    const DEF_MAX_WIDTH = 256 / 0.45;
    if (width >= DEF_MAX_WIDTH) return 2;
    else return (2 * width) / DEF_MAX_WIDTH;
  };

  return (
    <View className={"flex-1"}>
      <Modal
        visible={!!currentOrder && isFocused}
        onDismiss={() => setCurrentOrderId(null)}
        onRequestClose={() => setCurrentOrderId(null)}
        transparent={true}
        animationType={"none"}
      >
        <Pressable
          onPress={() => setCurrentOrderId(null)}
          className={
            "w-full h-full justify-center items-center bg-black/25 cursor-default"
          }
        >
          <Pressable className={"cursor-auto"}>
            <View
              className={"align-middle self-center w-5/6"}
              style={{
                transform: [{ scale: cardScale() }],
                width: 256,
              }}
            >
              <Pressable
                className={"self-end items-center bg-white/25 w-4"}
                onPress={() => setCurrentOrderId(null)}
              >
                <Text className={"text-center"}>X</Text>
              </Pressable>
              <OrderCard order={currentOrder} />
              {orderActionsBuilder(
                currentOrder,
                onActionClose,
                onActionRefresh,
              )}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
      <View className={"flex-1"}>
        <View className={"flex-1"}>
          <OrderMasonry
            orders={activeOrders()}
            onPressCard={(order) => setCurrentOrderId(order.id)}
            onRefresh={invalidateOrders}
            className={"flex-1"}
          />
        </View>
        {beforeComponent}
        <Button mode="outlined" onPress={invalidateOrders} style={{marginTop: 2, marginBottom: 12}}>
          Actualizar
        </Button>
        {inactiveOrders().length > 0 && (
          <View
            className={`border-t border-t-black/50 bg-white ${hideInactive ? "" : "flex-1"}`}
          >
            <TouchableOpacity
              onPress={() => setHideInactive(!hideInactive)}
              className={"flex-row justify-center items-center"}
            >
              <Icon size={32} source={arrowIcon} />
              <Text className={"font-bold text-xl my-4"}> Pasadas: </Text>
              <Icon size={32} source={arrowIcon} />
            </TouchableOpacity>
            {!hideInactive && (
              <OrderMasonry
                orders={inactiveOrders()}
                onPressCard={(order) => setCurrentOrderId(order.id)}
                onRefresh={invalidateOrders}
                inactive={true}
                className={"flex-1"}
              />
            )}
          </View>
        )}
      </View>
    </View>
  );
};
