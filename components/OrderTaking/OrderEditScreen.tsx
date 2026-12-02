import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useApi } from "@/hooks/useApi";
import { useIdemKey } from "@/hooks/useIdemKey";
import { useOrderForm } from "@/hooks/useOrderForm";
import { Item, ItemById, Order, OrderDraft } from "@/types";
import { CancelOrderModal } from "@/components/OrderTaking/CancelOrderModal";
import { OrderFormView } from "@/components/OrderTaking/OrderFormView";

export type OrderEditScreenProps = {
  orderId: string;
  queryKey: readonly unknown[];
  loadOrder: () => Promise<Order>;
  saveOrder: (
    draft: OrderDraft,
    headers?: Record<string, string>,
  ) => Promise<Order>;
  cancelOrder: (headers?: Record<string, string>) => Promise<unknown>;
  canEdit: (order: Order) => boolean;
  canCancel: (order: Order) => boolean;
  onSaved: () => void;
  onCanceled: () => void;
  onNotEditable: (order: Order) => void;
  onError: (message: string) => void;
};

/**
 * Lógica de edición compartida. La ruta decide quién puede editar/cancelar y
 * qué campos de rol (`waiter`, `customer_id`, `user_type`) se agregan.
 */
export const OrderEditScreen = ({
  orderId,
  queryKey,
  loadOrder,
  saveOrder,
  cancelOrder,
  canEdit,
  canCancel,
  onSaved,
  onCanceled,
  onNotEditable,
  onError,
}: OrderEditScreenProps) => {
  const form = useOrderForm();
  const { hydrateFromOrder } = form;
  const { getFoods, getDrinks } = useApi();
  const queryClient = useQueryClient();
  const saveIdem = useIdemKey();
  const cancelIdem = useIdemKey();
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const hydratedOrderId = useRef<number | null>(null);
  const reportedNotEditable = useRef<number | null>(null);

  const { data: order, isLoading: isLoadingOrder } = useQuery({
    queryKey: [...queryKey, orderId],
    queryFn: loadOrder,
    enabled: !!orderId,
  });
  const { data: foodsData, isLoading: isLoadingFoods } = useQuery({
    queryKey: ["foods"],
    queryFn: getFoods,
  });
  const { data: drinksData, isLoading: isLoadingDrinks } = useQuery({
    queryKey: ["drinks"],
    queryFn: getDrinks,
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

  const invalidate = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey });
    void queryClient.invalidateQueries({ queryKey: ["foods"] });
    void queryClient.invalidateQueries({ queryKey: ["drinks"] });
  }, [queryClient, queryKey]);

  useEffect(() => {
    if (!order || !foodsData || !drinksData) return;
    if (hydratedOrderId.current === order.id) return;
    hydratedOrderId.current = order.id;
    hydrateFromOrder(order, foods, drinks);
  }, [order, foodsData, drinksData, foods, drinks, hydrateFromOrder]);

  useEffect(() => {
    if (!order) return;
    if (canEdit(order)) return;
    if (reportedNotEditable.current === order.id) return;
    reportedNotEditable.current = order.id;
    onNotEditable(order);
  }, [order, canEdit, onNotEditable]);

  const saveMutation = useMutation({
    mutationFn: (draft: OrderDraft) =>
      saveOrder(draft, { "Idempotency-Key": saveIdem.idemKey.current ?? "" }),
    onSuccess: () => {
      invalidate();
      onSaved();
    },
    onError: (error: unknown) => {
      console.error(error);
      onError(error instanceof Error ? error.message : String(error));
      invalidate();
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () =>
      cancelOrder({ "Idempotency-Key": cancelIdem.idemKey.current ?? "" }),
    onSuccess: () => {
      setCancelModalVisible(false);
      invalidate();
      onCanceled();
    },
    onError: (error: unknown) => {
      console.error(error);
      setCancelModalVisible(false);
      onError(error instanceof Error ? error.message : String(error));
      invalidate();
    },
  });

  if (isLoadingOrder || isLoadingFoods || isLoadingDrinks || !order) {
    return <ActivityIndicator size="large" />;
  }
  if (!canEdit(order)) return null;

  return (
    <>
      <OrderFormView
        form={form}
        foods={Object.values(foods)}
        drinks={Object.values(drinks)}
        cancelText={"Anular"}
        onCancel={() => {
          if (canCancel(order)) setCancelModalVisible(true);
        }}
        onConfirm={() => {
          // Clave nueva por operación: el replay de guardar no debe devolver
          // el resultado de cancelar (ni viceversa).
          saveIdem.regenerateKey();
          saveMutation.mutate(form.toDraft());
        }}
        isLoading={saveMutation.isPending || cancelMutation.isPending}
        isEnabled={form.totalPrice > 0 && !!form.customerName}
      />
      <CancelOrderModal
        visible={cancelModalVisible}
        onDismiss={() => setCancelModalVisible(false)}
        onConfirm={() => {
          cancelIdem.regenerateKey();
          cancelMutation.mutate();
        }}
        isLoading={cancelMutation.isPending}
      />
    </>
  );
};
