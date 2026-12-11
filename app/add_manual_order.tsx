import { useContext, useEffect, useRef, useState } from "react";
import {
  AlertContext,
  AlertContextType,
  UserTypeContext,
  UserTypeContextType,
} from "@/app/_layout";
import { useIsFocused } from "expo-router";
import { useApi } from "@/hooks/useApi";
import {
  Extra,
  Item,
  ItemById,
  OrderToPlace,
  PaymentType,
  QuantityByExtra,
  QuantityByItem,
  UserType,
} from "@/types";
import { View } from "react-native";
import type { TextInputInstance } from "react-native";
import {PaperProvider, TextInput} from "react-native-paper";
import { Theme } from "@/constants/Colors";
import { ConfirmOrderModal } from "@/components/OrderTaking/ConfirmOrderModal";
import { Href, router } from "expo-router";
import { TableTopBar } from "@/components/OrderTaking/TableTopBar";
import { FoodPicker } from "@/components/OrderTaking/FoodPicker";
import { ConfirmBottomBar } from "@/components/OrderTaking/ConfirmBottomBar";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useIdemKey } from "@/hooks/useIdemKey";
import { useFocusRemount } from "@/hooks/useFocusRemount";
import { useOrderNumberMemory } from "@/hooks/useOrderNumberMemory";

const InternalAddManualOrder = ({ reset }: { reset: () => void }) => {
  const { setAlertMessage, setOnDismiss } = useContext(
    AlertContext,
  ) as AlertContextType;
  const { userType } = useContext(UserTypeContext) as UserTypeContextType;
  const isFocused = useIsFocused();
  const { getDrinks, getFoods, getExtras, placeOrder } = useApi();

  const [customerName, setCustomerName] = useState<string>("");
  const [currentTable, setCurrentTable] = useState<string>("");
  const [orderNumber, setOrderNumber] = useState<string>("");
  const [comment, setComment] = useState("");
  const commentInputRef = useRef<TextInputInstance>(null);

  const { idemKey, regenerateKey } = useIdemKey();
  const { getSuggestedOrderNumber, rememberOrderNumber } = useOrderNumberMemory();

  useEffect(() => {
    let active = true;
    getSuggestedOrderNumber().then((suggested) => {
      if (active) setOrderNumber((current) => current || suggested);
    });
    return () => {
      active = false;
    };
  }, [getSuggestedOrderNumber]);

  // Use React Query for fetching foods
  const { data: foodsData, isLoading: isLoadingFoods } = useQuery({
    queryKey: ["foods"],
    queryFn: getFoods,
    enabled: isFocused,
  });

  // Use React Query for fetching drinks
  const { data: drinksData, isLoading: isLoadingDrinks } = useQuery({
    queryKey: ["drinks"],
    queryFn: getDrinks,
    enabled: isFocused,
  });

  // Use React Query for fetching extras (no stock)
  const { data: extrasData, isLoading: isLoadingExtras } = useQuery({
    queryKey: ["extras"],
    queryFn: getExtras,
    enabled: isFocused,
  });

  const queryClient = useQueryClient();
  const invalidateQueries = () => {
    queryClient.invalidateQueries({ queryKey: ["foods"] });
    queryClient.invalidateQueries({ queryKey: ["drinks"] });
    queryClient.invalidateQueries({ queryKey: ["extras"] });
  };
  useEffect(() => {
    invalidateQueries();
    return () => invalidateQueries();
  }, [isFocused]);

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

  const extras: Extra[] = extrasData ?? [];

  // Use React Query mutation for placing orders
  const placeOrderMutation = useMutation({
    mutationFn: (order: OrderToPlace) =>
      placeOrder(order, { "Idempotency-Key": idemKey.current || "" }),
    onSuccess: (response) => {
      let target: Href;
      if (userType == UserType.Chef) target = "/chef/orders";
      else if (userType == UserType.Cashier) target = "/cashier/orders";
      else target = "/";

      invalidateQueries();
      void rememberOrderNumber(orderNumber);
      setOnDismiss(() => router.navigate(target));
      setAlertMessage(
        response.orderNumber
          ? `Comanda agregada: #${response.orderNumber}`
          : "Comanda agregada sin número",
      );
      reset();
      regenerateKey();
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
      throw Error("Selecciona un método de pago");
    }

    const otp: OrderToPlace = {
      customer_name: customerName,
      food: [...foodToOrder.entries()].map(([food, quantity]) => ({
        id: food.id,
        quantity,
      })),
      drinks: [...drinksToOrder.entries()].map(([drink, quantity]) => ({
        id: drink.id,
        quantity,
      })),
      extras: [...extrasToOrder.entries()].map(([extra, quantity]) => ({
        id: extra.id,
        quantity,
      })),
      payment_type: paymentMethod,
      comment: comment,
      user_type: userType,
    };
    if (currentTable) otp.table = currentTable;
    if (orderNumber.trim()) otp.order_number = orderNumber.trim();
    return otp;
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
  const [extrasToOrder, setExtrasToOrder] = useState<QuantityByExtra>(new Map());
  const addExtraToOrder = (extra: Extra, quantity: number) => {
    if (quantity > 0)
      setExtrasToOrder(new Map(extrasToOrder).set(extra, quantity));
    else
      setExtrasToOrder((prevExtrasToOrder) => {
        const newExtrasToOrder = new Map(prevExtrasToOrder);
        newExtrasToOrder.delete(extra);
        return newExtrasToOrder;
      });
  };
  let totalPrice = 0;
  foodToOrder.forEach((qty, food) => {
    totalPrice += food.price * qty;
  });
  drinksToOrder.forEach((qty, drink) => {
    totalPrice += drink.price * qty;
  });
  extrasToOrder.forEach((qty, extra) => {
    totalPrice += extra.price * qty;
  });

  useEffect(() => {
    regenerateKey();
  }, [currentTable, orderNumber, totalPrice, comment, userType, regenerateKey]);

  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentType | "">("");

  return (
    <PaperProvider theme={Theme}>
      <ConfirmOrderModal
        modalVisible={modalVisible}
        setModalVisible={setModalVisible}
        foodToOrder={foodToOrder}
        drinksToOrder={drinksToOrder}
        extrasToOrder={extrasToOrder}
        totalPrice={totalPrice}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        onConfirm={() => placeOrderMutation.mutate(buildOrder())}
        isLoading={placeOrderMutation.isPending}
        orderNumber={orderNumber}
        showOrderNumberWarning={true}
      />
      <View
        className={"flex-1"}
        onStartShouldSetResponder={() => {
          commentInputRef.current?.blur();
          return false;
        }}
      >
        <TableTopBar
          currentTable={currentTable}
          setCurrentTable={setCurrentTable}
          currentName={customerName}
          setCurrentName={setCustomerName}
          orderNumber={orderNumber}
          setOrderNumber={setOrderNumber}
        />
        <FoodPicker
          foods={Object.values(foods)}
          drinks={Object.values(drinks)}
          extras={extras}
          foodToOrder={foodToOrder}
          drinksToOrder={drinksToOrder}
          extrasToOrder={extrasToOrder}
          addFoodToOrder={addFoodToOrder}
          addDrinksToOrder={addDrinkToOrder}
          addExtraToOrder={addExtraToOrder}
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

const AddManualOrder = () => {
  const { key, reset } = useFocusRemount();
  return <InternalAddManualOrder key={key} reset={reset} />;
};

export default AddManualOrder;
