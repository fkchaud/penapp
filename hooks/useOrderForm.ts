import { useCallback, useMemo, useState } from "react";

import {
  Item,
  ItemById,
  Order,
  OrderDraft,
  PaymentType,
  QuantityByItem,
} from "@/types";

export type OrderForm = {
  currentTable: string;
  setCurrentTable: (table: string) => void;
  customerName: string;
  setCustomerName: (name: string) => void;
  comment: string;
  setComment: (comment: string) => void;
  paymentMethod: PaymentType | "";
  setPaymentMethod: (payment: PaymentType) => void;
  foodToOrder: QuantityByItem;
  drinksToOrder: QuantityByItem;
  addFoodToOrder: (food: Item, quantity: number) => void;
  addDrinkToOrder: (drink: Item, quantity: number) => void;
  totalPrice: number;
  hydrateFromOrder: (order: Order, foods: ItemById, drinks: ItemById) => void;
  toDraft: () => OrderDraft;
  reset: () => void;
};

/**
 * Estado del formulario de pedidos, compartido por las pantallas de creación
 * (mozo / cliente / pedido manual) y de edición. No conoce roles ni API.
 */
export const useOrderForm = ({
  initialTable = "",
  initialCustomerName = "",
}: {
  initialTable?: string;
  initialCustomerName?: string;
} = {}): OrderForm => {
  const [currentTable, setCurrentTable] = useState(initialTable);
  const [customerName, setCustomerName] = useState(initialCustomerName);
  const [comment, setComment] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentType | "">("");
  const [foodToOrder, setFoodToOrder] = useState<QuantityByItem>(new Map());
  const [drinksToOrder, setDrinksToOrder] = useState<QuantityByItem>(new Map());

  const addFoodToOrder = useCallback((food: Item, quantity: number) => {
    setFoodToOrder((prev) => {
      const next = new Map(prev);
      if (quantity > 0) next.set(food, quantity);
      else next.delete(food);
      return next;
    });
  }, []);

  const addDrinkToOrder = useCallback((drink: Item, quantity: number) => {
    setDrinksToOrder((prev) => {
      const next = new Map(prev);
      if (quantity > 0) next.set(drink, quantity);
      else next.delete(drink);
      return next;
    });
  }, []);

  const totalPrice = useMemo(() => {
    let price = 0;
    foodToOrder.forEach((qty, food) => {
      price += food.price * qty;
    });
    drinksToOrder.forEach((qty, drink) => {
      price += drink.price * qty;
    });
    return price;
  }, [foodToOrder, drinksToOrder]);

  const hydrateFromOrder = useCallback(
    (order: Order, foods: ItemById, drinks: ItemById) => {
      setFoodToOrder(
        new Map(
          order.foods.map((ordered) => [
            foods[ordered.food.id] ?? ordered.food,
            ordered.quantity,
          ]),
        ),
      );
      setDrinksToOrder(
        new Map(
          order.drinks.map((ordered) => [
            drinks[ordered.drink.id] ?? ordered.drink,
            ordered.quantity,
          ]),
        ),
      );
      setCustomerName(order.customer_name ?? "");
      setCurrentTable(order.table ?? "");
      setComment(order.comment ?? "");
      setPaymentMethod(order.payment_type);
    },
    [],
  );

  const toDraft = useCallback(
    (): OrderDraft => ({
      table: currentTable,
      customer_name: customerName.trim(),
      food: [...foodToOrder.entries()].map(([food, quantity]) => ({
        id: food.id,
        quantity,
      })),
      drinks: [...drinksToOrder.entries()].map(([drink, quantity]) => ({
        id: drink.id,
        quantity,
      })),
      payment_type: paymentMethod as PaymentType,
      comment,
    }),
    [currentTable, customerName, foodToOrder, drinksToOrder, paymentMethod, comment],
  );

  const reset = useCallback(() => {
    setCurrentTable(initialTable);
    setCustomerName(initialCustomerName);
    setComment("");
    setPaymentMethod("");
    setFoodToOrder(new Map());
    setDrinksToOrder(new Map());
  }, [initialTable, initialCustomerName]);

  return {
    currentTable,
    setCurrentTable,
    customerName,
    setCustomerName,
    comment,
    setComment,
    paymentMethod,
    setPaymentMethod,
    foodToOrder,
    drinksToOrder,
    addFoodToOrder,
    addDrinkToOrder,
    totalPrice,
    hydrateFromOrder,
    toDraft,
    reset,
  };
};
