import { Button } from "@/components/Button";
import { Modal, Text, View } from "react-native";

type CancelOrderModalProps = {
  visible: boolean;
  onDismiss: () => void;
  onConfirm: () => void;
  isLoading: boolean;
  message?: string;
};

/** Confirmación de anulación, compartida por la edición y la lista del cliente. */
export const CancelOrderModal = ({
  visible,
  onDismiss,
  onConfirm,
  isLoading,
  message = "¿Desea anular el pedido? Esta acción no se puede deshacer.",
}: CancelOrderModalProps) => (
  <Modal
    visible={visible}
    onDismiss={onDismiss}
    onRequestClose={onDismiss}
    transparent={true}
    animationType={"fade"}
  >
    <View className={"flex-1 justify-center items-center bg-black/25"}>
      <View className={"align-middle bg-white p-6 shadow w-5/6"}>
        <View className={"align-middle"}>
          <Text>{message}</Text>
          <Text> </Text>
        </View>
        <View>
          <Button
            compact={true}
            mode={"contained"}
            onPress={onConfirm}
            loading={isLoading}
            disabled={isLoading}
          >
            Anular pedido
          </Button>
          <Button compact={true} mode={"outlined"} onPress={onDismiss}>
            No anular
          </Button>
        </View>
      </View>
    </View>
  </Modal>
);
