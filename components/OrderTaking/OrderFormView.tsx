import { useRef, useState } from "react";
import { View } from "react-native";
import type { TextInputInstance } from "react-native";
import { PaperProvider, TextInput } from "react-native-paper";

import { Theme } from "@/constants/Colors";
import { OrderForm } from "@/hooks/useOrderForm";
import { Item, Extra } from "@/types";
import { ConfirmBottomBar } from "@/components/OrderTaking/ConfirmBottomBar";
import { ConfirmOrderModal } from "@/components/OrderTaking/ConfirmOrderModal";
import { FoodPicker } from "@/components/OrderTaking/FoodPicker";
import { TableTopBar } from "@/components/OrderTaking/TableTopBar";

type OrderFormViewProps = {
  form: OrderForm;
  cancelText: string;
  onCancel: () => void;
  onConfirm: () => void;
  isLoading: boolean;
  isEnabled: boolean;
  foods: Item[];
  drinks: Item[];
  extras: Extra[];
};

/** Parte presentacional compartida por creación y edición de pedidos. */
export const OrderFormView = ({
  form,
  cancelText,
  onCancel,
  onConfirm,
  isLoading,
  isEnabled,
  foods,
  drinks,
  extras,
}: OrderFormViewProps) => {
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const commentInputRef = useRef<TextInputInstance>(null);

  return (
    <PaperProvider theme={Theme}>
      <ConfirmOrderModal
        modalVisible={confirmModalVisible}
        setModalVisible={setConfirmModalVisible}
        foodToOrder={form.foodToOrder}
        drinksToOrder={form.drinksToOrder}
        extrasToOrder={form.extrasToOrder}
        totalPrice={form.totalPrice}
        paymentMethod={form.paymentMethod}
        setPaymentMethod={form.setPaymentMethod}
        onConfirm={() => {
          onConfirm();
          setConfirmModalVisible(false);
        }}
        isLoading={isLoading}
      />
      <View
        className={"flex-1"}
        onStartShouldSetResponder={() => {
          commentInputRef.current?.blur();
          return false;
        }}
      >
        <TableTopBar
          currentTable={form.currentTable}
          setCurrentTable={form.setCurrentTable}
          currentName={form.customerName}
          setCurrentName={form.setCustomerName}
        />
        <FoodPicker
          foods={foods}
          drinks={drinks}
          extras={extras}
          foodToOrder={form.foodToOrder}
          drinksToOrder={form.drinksToOrder}
          extrasToOrder={form.extrasToOrder}
          addFoodToOrder={form.addFoodToOrder}
          addDrinksToOrder={form.addDrinkToOrder}
          addExtraToOrder={form.addExtraToOrder}
        />
        <ConfirmBottomBar
          commentInputRef={commentInputRef}
          comment={form.comment}
          setComment={form.setComment}
          totalPrice={form.totalPrice}
          cancelText={cancelText}
          onCancel={onCancel}
          onContinue={() => setConfirmModalVisible(true)}
          isEnabled={isEnabled}
        />
      </View>
    </PaperProvider>
  );
};
