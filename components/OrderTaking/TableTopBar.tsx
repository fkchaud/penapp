import { TextInput } from "react-native-paper";
import { View } from "react-native";
import { TopBar } from "@/components/TopBar";

/**
 * Barra de mesa controlada: no conoce el contexto del cliente ni el foco de
 * la pantalla. El valor y el setter los provee `useOrderForm`.
 */
type TableTopBarProps = {
  currentTable: string;
  setCurrentTable: (table: string) => void;
  currentName: string;
  setCurrentName: (name: string) => void;
  /** Sólo el alta manual por caja/cocina muestra el número de talonario. */
  orderNumber?: string;
  setOrderNumber?: (orderNumber: string) => void;
};
export const TableTopBar = ({
  currentTable,
  setCurrentTable,
  currentName,
  setCurrentName,
  orderNumber,
  setOrderNumber,
}: TableTopBarProps) => {
  return (
    <TopBar>
      <TextInput
        mode="outlined"
        label="A nombre de:"
        value={currentName}
        onChangeText={setCurrentName}
        style={{ marginBottom: 4 }}
        error={!currentName}
      />
      <View className={"flex-row gap-2"}>
        <TextInput
          mode="outlined"
          label="Mesa:"
          value={currentTable}
          onChangeText={setCurrentTable}
          style={{ flex: 1, marginBottom: 8 }}
        />
        {setOrderNumber && (
          <TextInput
            mode="outlined"
            label="Nº de pedido:"
            value={orderNumber ?? ""}
            onChangeText={setOrderNumber}
            style={{ flex: 1, marginBottom: 8 }}
          />
        )}
      </View>
    </TopBar>
  );
};
