import { useCallback, useEffect } from "react";
import { ActivityIndicator } from "react-native";
import { useFocusEffect } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useApi } from "@/hooks/useApi";
import { useIdemKey } from "@/hooks/useIdemKey";
import { useOrderForm } from "@/hooks/useOrderForm";
import { Extra, Item, ItemById, OrderDraft } from "@/types";
import { OrderFormView } from "@/components/OrderTaking/OrderFormView";

export type OrderEntryScreenProps = {
  initialTable?: string;
  initialCustomerName?: string;
  submitOrder: (
    draft: OrderDraft,
    headers?: Record<string, string>,
  ) => Promise<{ orderId: number }>;
  onPlaced: (orderId: number) => void;
  onError: (message: string) => void;
  reset: () => void;
};

/**
 * Lógica de creación de pedidos. No sabe si la pantalla es de mozo, cliente
 * o pedido manual: el rol lo decide `submitOrder` en la ruta.
 */
export const OrderEntryScreen = ({
  initialTable,
  initialCustomerName,
  submitOrder,
  onPlaced,
  onError,
  reset,
}: OrderEntryScreenProps) => {
  const form = useOrderForm({
    initialTable,
    initialCustomerName,
  });
  const { getFoods, getDrinks, getExtras } = useApi();
  const queryClient = useQueryClient();
  const { idemKey, regenerateKey } = useIdemKey();

  const invalidateItems = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["foods"] });
    void queryClient.invalidateQueries({ queryKey: ["drinks"] });
    void queryClient.invalidateQueries({ queryKey: ["extras"] });
  }, [queryClient]);

  useFocusEffect(
    useCallback(() => {
      invalidateItems();
    }, [invalidateItems]),
  );

  useEffect(() => {
    regenerateKey();
  }, [form.currentTable, form.totalPrice, form.comment, regenerateKey]);

  const { data: foodsData, isLoading: isLoadingFoods } = useQuery({
    queryKey: ["foods"],
    queryFn: getFoods,
  });
  const { data: drinksData, isLoading: isLoadingDrinks } = useQuery({
    queryKey: ["drinks"],
    queryFn: getDrinks,
  });
  const { data: extrasData, isLoading: isLoadingExtras } = useQuery({
    queryKey: ["extras"],
    queryFn: getExtras,
  });

  const foods: ItemById = (foodsData ?? []).reduce((acc: ItemById, f: Item) => {
    acc[f.id] = f;
    return acc;
  }, {});
  const drinks: ItemById = (drinksData ?? []).reduce(
    (acc: ItemById, d: Item) => {
      acc[d.id] = d;
      return acc;
    },
    {},
  );
  const extras: Extra[] = extrasData ?? [];

  const mutation = useMutation({
    mutationFn: (draft: OrderDraft) =>
      submitOrder(draft, { "Idempotency-Key": idemKey.current ?? "" }),
    onSuccess: ({ orderId }) => {
      invalidateItems();
      regenerateKey();
      reset();
      onPlaced(orderId);
    },
    onError: (error: unknown) => {
      console.error(error);
      onError(error instanceof Error ? error.message : String(error));
      invalidateItems();
    },
  });

  if (isLoadingFoods || isLoadingDrinks || isLoadingExtras) {
    return <ActivityIndicator size="large" />;
  }

  return (
    <OrderFormView
      form={form}
      foods={Object.values(foods)}
      drinks={Object.values(drinks)}
      extras={extras}
      cancelText={"Limpiar"}
      onCancel={reset}
      onConfirm={() => mutation.mutate(form.toDraft())}
      isLoading={mutation.isPending}
      isEnabled={form.totalPrice > 0 && !!form.customerName}
    />
  );
};
