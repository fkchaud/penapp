import { useContext, useEffect, useRef, useState } from "react";
import { View } from "react-native";
import type { TextInputInstance } from "react-native";
import { PaperProvider, TextInput } from "react-native-paper";
import { ClientContext } from "@/contexts/ClientContext";
import { useIsFocused } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import "@/css/global.css";
import {
  Item,
  ItemById,
  OrderToPlace,
  PaymentType,
  QuantityByItem,
  UserType,
} from "@/types";
import { Theme } from "@/constants/Colors";
import {
  AlertContext,
  AlertContextType,
  UserTypeContext,
  UserTypeContextType,
  WaiterContext,
  WaiterContextType,
} from "@/app/_layout";
import { useApi } from "@/hooks/useApi";
import { FoodPicker } from "@/components/OrderTaking/FoodPicker";
import { TableTopBar } from "@/components/OrderTaking/TableTopBar";
import { ConfirmBottomBar } from "@/components/OrderTaking/ConfirmBottomBar";
import { ConfirmOrderModal } from "@/components/OrderTaking/ConfirmOrderModal";
import { useIdemKey } from "@/hooks/useIdemKey";
import { useRouter } from "expo-router";

const InternalTakeOrder = ({ reset }: { reset: () => void }) => {
  const router = useRouter();
  const { userType } = useContext(UserTypeContext) as UserTypeContextType;
  const { waiter } = useContext(WaiterContext) as WaiterContextType;
  const { client } = useContext(ClientContext) as any;
  const { setAlertMessage, setOnDismiss } = useContext(
    AlertContext,
  ) as AlertContextType;
  const isFocused = useIsFocused();
  const { getDrinks, getFoods, placeOrder } = useApi();
  const queryClient = useQueryClient();
  const invalidateQueries = () => {
    queryClient.invalidateQueries({ queryKey: ["foods"] });
    queryClient.invalidateQueries({ queryKey: ["drinks"] });
  };
  useEffect(() => {
    invalidateQueries();
    return () => invalidateQueries();
  }, [isFocused]);

  // Guard: redirect if no waiter/client when screen is focused
  useEffect(() => {
    if (!isFocused) return;

    // Give a small delay to allow AsyncStorage to load waiter
    const timeoutId = setTimeout(() => {
      if (!waiter && !client) {
        router.replace("/");
      }
    }, 100);

    return () => clearTimeout(timeoutId);
  }, [isFocused, waiter, client, router]);

  const [currentTable, setCurrentTable] = useState<string>("");
  const [customerName, setCustomerName] = useState<string>("");
  const [totalPrice, setTotalPrice] = useState(0);
  const [comment, setComment] = useState("");
  const commentInputRef = useRef<TextInputInstance>(null);

  const { idemKey, regenerateKey } = useIdemKey();

  useEffect(() => {
    if (client?.table && !currentTable) {
      setCurrentTable(client.table);
    }
  }, [client, currentTable]);

  const [initializedName, setInitializedName] = useState(false)
  useEffect(() => {
    if (client && !customerName && !initializedName) {
      setCustomerName(client.name);
      setInitializedName(true);
    }
  }, [client, customerName]);
  useEffect(() => {
    if (!isFocused) setInitializedName(false);
  }, [isFocused])

  useEffect(() => {
    regenerateKey();
  }, [isFocused, currentTable, totalPrice, comment]);

  // Use React Query for fetching foods
  const { data: foodsData } = useQuery({
    queryKey: ["foods"],
    queryFn: getFoods,
    enabled: isFocused,
    refetchOnWindowFocus: true,
  });

  // Use React Query for fetching drinks
  const { data: drinksData } = useQuery({
    queryKey: ["drinks"],
    queryFn: getDrinks,
    enabled: isFocused,
    refetchOnWindowFocus: true,
  });

  // Transform foods and drinks data to ItemById format
  const foods: ItemById = foodsData
    ? foodsData.reduce((acc: ItemById, f: Item) => {
        acc[f.id] = f;
        return acc;
      }, {})
    : {};

  const drinks: ItemById = drinksData
    ? drinksData.reduce((acc: ItemById, d: Item) => {
        acc[d.id] = d;
        return acc;
      }, {})
    : {};

  // Use React Query mutation for placing orders
  const placeOrderMutation = useMutation({
    mutationFn: (order: OrderToPlace) =>
      placeOrder(order, { "Idempotency-Key": idemKey.current || "" }),
    onSuccess: (response) => {
      invalidateQueries();
      if (client) {
        setOnDismiss(() => router.navigate("/waiter/orders"));
        setAlertMessage(
          `Pedido #${response.orderId} realizado. Acercate a pagar a la caja.`,
        );
      } else {
        setOnDismiss(() => router.navigate("/waiter/orders"));
        setAlertMessage(`Comanda enviada: #${response.orderId}`);
      }
      regenerateKey();
      reset();
    },
    onError: (error: unknown) => {
      console.error(error);
      setOnDismiss(null);
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      setAlertMessage("Error: " + errorMessage);
      invalidateQueries();
    },
  });

  const buildOrder: () => OrderToPlace = () => {
    if (!paymentMethod) {
      console.error("Empty payment method");
      throw Error("Empty payment method");
    }
    return {
      customer_id: client ? client.clientId : undefined,
      customer_name: client ? customerName.trim() || client.name : undefined,
      customer_whatsapp: client ? client.whatsapp : undefined,
      table: currentTable,
      food: [...foodToOrder.entries()].map(([food, quantity]) => ({
        id: food.id,
        quantity,
      })),
      drinks: [...drinksToOrder.entries()].map(([drink, quantity]) => ({
        id: drink.id,
        quantity,
      })),
      payment_type: paymentMethod,
      comment: comment,
      user_type: client ? UserType.Customer : userType,
    };
  };

  const recalculatePrice = (
    foodToOrder: QuantityByItem,
    drinksToOrder: QuantityByItem,
  ) => {
    let price = 0;
    foodToOrder.forEach((qty, food) => {
      price += food.price * qty;
    });
    drinksToOrder.forEach((qty, drink) => {
      price += drink.price * qty;
    });
    setTotalPrice(price);
  };

  const [foodToOrder, setFoodToOrder] = useState<QuantityByItem>(new Map());
  const addFoodToOrder = (food: Item, quantity: number) => {
    if (quantity > 0) setFoodToOrder(new Map(foodToOrder).set(food, quantity));
    else
      setFoodToOrder((prevFoodToOrder) => {
        const newFoodToOrder = new Map(prevFoodToOrder);
        newFoodToOrder.delete(food);
        return newFoodToOrder;
      });
  };
  const [drinksToOrder, setDrinksToOrder] = useState<QuantityByItem>(new Map());
  const addDrinkToOrder = (drink: Item, quantity: number) => {
    if (quantity > 0)
      setDrinksToOrder(new Map(drinksToOrder).set(drink, quantity));
    else
      setDrinksToOrder((prevDrinksToOrder) => {
        const newDrinksToOrder = new Map(prevDrinksToOrder);
        newDrinksToOrder.delete(drink);
        return newDrinksToOrder;
      });
  };
  // Recalculate price every time foodToOrder and drinksToOrder are updated
  useEffect(() => {
    recalculatePrice(foodToOrder, drinksToOrder);
  }, [foodToOrder, drinksToOrder]);

  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentType | "">("");

  return (
    <PaperProvider theme={Theme}>
      <ConfirmOrderModal
        modalVisible={modalVisible}
        setModalVisible={setModalVisible}
        foodToOrder={foodToOrder}
        drinksToOrder={drinksToOrder}
        totalPrice={totalPrice}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        onConfirm={() => placeOrderMutation.mutate(buildOrder())}
        isLoading={placeOrderMutation.isPending}
      />
      <View
        className={"flex-1"}
        onStartShouldSetResponder={() => {
          commentInputRef.current?.blur();
          return false;
        }}
      >
        <TableTopBar
          setCurrentTable={setCurrentTable}
        />
        <View style={{ paddingHorizontal: 8, paddingTop: 4 }}>
          <TextInput
            mode="outlined"
            label="A nombre de..."
            value={customerName}
            onChangeText={setCustomerName}
            style={{ marginBottom: 8 }}
            error={!customerName}
          />
        </View>
        <FoodPicker
          foods={Object.values(foods)}
          drinks={Object.values(drinks)}
          foodToOrder={foodToOrder}
          drinksToOrder={drinksToOrder}
          addFoodToOrder={addFoodToOrder}
          addDrinksToOrder={addDrinkToOrder}
        />
        <ConfirmBottomBar
          commentInputRef={commentInputRef}
          comment={comment}
          setComment={setComment}
          totalPrice={totalPrice}
          cancelText={"Limpiar"}
          onCancel={reset}
          onContinue={() => setModalVisible(true)}
          isEnabled={totalPrice > 0 && !!customerName}
        />
      </View>
    </PaperProvider>
  );
};

const TakeOrder = () => {
  const [key, setKey] = useState<string>();

  const reset = () => setKey(Math.random().toString());
  const isFocused = useIsFocused();
  useEffect(() => {
    reset();
  }, [isFocused]);

  return <InternalTakeOrder key={key} reset={reset} />;
};

export default TakeOrder;
