import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Icon, IconButton } from "react-native-paper";
import { useIsFocused } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/Button";
import { ClientOrderCard } from "@/components/ClientOrders/ClientOrderCard";
import {
  CLIENT_ACTIVE_STATUSES,
  CLIENT_INACTIVE_STATUSES,
} from "@/components/ClientOrders/clientOrderStatus";
import { useApi } from "@/hooks/useApi";
import { Order } from "@/types";
import {Colors} from "@/constants/Colors";

export type ClientOrderListingProps = {
  customerId: string;
  onCreateOrder: () => void;
  onEditOrder: (order: Order) => void;
  onCancelOrder: (order: Order) => void;
};

const LoadingState = () => (
  <View className="flex-1 items-center justify-center gap-3 py-16">
    <ActivityIndicator size="large" />
    <Text className="text-sm text-stone-500">Cargando tus pedidos…</Text>
  </View>
);

const ErrorState = ({ onRetry }: { onRetry: () => void }) => (
  <View className="items-center gap-3 rounded-2xl border border-stone-200 bg-white p-8">
    <Icon size={44} source="cloud-alert-outline" color="#a8a29e" />
    <Text className="text-lg font-bold text-stone-800">
      No pudimos cargar tus pedidos
    </Text>
    <Text className="text-center text-sm text-stone-500">
      Revisá tu conexión e intentá de nuevo.
    </Text>
    <Button mode="contained" onPress={onRetry}>
      Reintentar
    </Button>
  </View>
);

const EmptyState = () => (
  <View className="items-center gap-3 rounded-2xl border border-dashed border-stone-300 bg-white/70 px-6 py-10">
    <View className="h-16 w-16 items-center justify-center rounded-full bg-amber-100">
      <Icon size={32} source="receipt-text-outline" color="#92400e" />
    </View>
    <Text className="text-lg font-bold text-stone-800">
      Todavía no hiciste pedidos
    </Text>
    <Text className="text-center text-sm text-stone-500">
      Cuando hagas tu primer pedido, vas a poder seguirlo acá.
    </Text>
  </View>
);

const SectionTitle = ({ title, count }: { title: string; count: number }) => (
  <View className="flex-row items-center justify-between">
    <Text className="text-xs font-bold uppercase tracking-widest text-stone-500">
      {title}
    </Text>
    <Text className="text-xs font-semibold text-stone-400">{count}</Text>
  </View>
);

/**
 * Lista exclusiva del cliente: una sola columna, tarjetas grandes, sin masonry.
 * Conserva la query y el polling de la lista compartida, pero no abre modal.
 */
export const ClientOrderListing = ({
  customerId,
  onCreateOrder,
  onEditOrder,
  onCancelOrder,
}: ClientOrderListingProps) => {
  const isFocused = useIsFocused();
  const queryClient = useQueryClient();
  const { getOrders } = useApi();
  const [showPast, setShowPast] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const { data: orders, isPending, refetch } = useQuery({
    queryKey: ["orders", { customer_id: customerId }],
    queryFn: () => getOrders({ customer_id: customerId }),
    refetchInterval: isFocused ? 10000 : false,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });

  const invalidateOrders = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ["orders"] }),
    [queryClient],
  );

  useEffect(() => {
    if (!isFocused) return;
    void invalidateOrders();
  }, [isFocused, invalidateOrders]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await invalidateOrders();
    } finally {
      setRefreshing(false);
    }
  }, [invalidateOrders]);

  const header = (
    <View className="flex-row items-center gap-2">
      <Button
        mode="contained"
        icon="plus"
        onPress={onCreateOrder}
        style={{ flex: 1 }}
        contentStyle={{ minHeight: 48 }}
      >
        Hacer pedido
      </Button>
      <IconButton
        icon="refresh"
        mode="outlined"
        onPress={() => void handleRefresh()}
        accessibilityLabel="Actualizar pedidos"
        theme={{
          colors: {
            onSurfaceVariant: Colors.primaryRedColor,
            outline: Colors.primaryRedColor,
          },
        }}
      />
    </View>
  );

  const withScroll = (content: ReactNode) => (
    <View className="flex-1 bg-[#f7f3ee]">
      <ScrollView
        className="flex-1"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor="#817066"
            colors={["#817066"]}
          />
        }
      >
        <View className="w-full max-w-2xl self-center" style={{ gap: 16 }}>
          {header}
          {content}
        </View>
      </ScrollView>
    </View>
  );

  if (isPending) return withScroll(<LoadingState />);
  if (!orders) {
    return withScroll(<ErrorState onRetry={() => void refetch()} />);
  }

  const sortedOrders = [...orders].sort((a, b) => b.id - a.id);
  const activeOrders = sortedOrders.filter((order) =>
    CLIENT_ACTIVE_STATUSES.includes(order.last_status.status),
  );
  const inactiveOrders = sortedOrders.filter((order) =>
    CLIENT_INACTIVE_STATUSES.includes(order.last_status.status),
  );

  return withScroll(
    <>
      {orders.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <View className="gap-2">
            <SectionTitle title="En curso" count={activeOrders.length} />
            {activeOrders.length === 0 ? (
              <View className="rounded-2xl border border-dashed border-stone-300 bg-white/60 p-4">
                <Text className="text-sm text-stone-500">
                  No tenés pedidos en curso.
                </Text>
              </View>
            ) : (
              activeOrders.map((order) => (
                <ClientOrderCard
                  key={order.id}
                  order={order}
                  onEdit={onEditOrder}
                  onCancel={onCancelOrder}
                />
              ))
            )}
          </View>

          {inactiveOrders.length > 0 ? (
            <View className="gap-2">
              <TouchableOpacity
                onPress={() => setShowPast((value) => !value)}
                accessibilityRole="button"
                accessibilityState={{ expanded: showPast }}
                className="flex-row items-center justify-between rounded-xl bg-white/70 px-4 py-3"
              >
                <Text className="text-sm font-semibold text-stone-600">
                  Anteriores ({inactiveOrders.length})
                </Text>
                <Icon
                  size={20}
                  source={showPast ? "chevron-up" : "chevron-down"}
                  color="#78716c"
                />
              </TouchableOpacity>

              {showPast
                ? inactiveOrders.map((order) => (
                    <ClientOrderCard key={order.id} order={order} inactive />
                  ))
                : null}
            </View>
          ) : null}
        </>
      )}
    </>,
  );
};

export default ClientOrderListing;
