import { Text, View } from "react-native";
import { TextInput } from "react-native-paper";
import { TopBar } from "@/components/TopBar";

/**
 * Barra de mesa controlada: no conoce el contexto del cliente ni el foco de
 * la pantalla. El valor y el setter los provee `useOrderForm`.
 */
type TableTopBarProps = {
  currentTable: string;
  setCurrentTable: (table: string) => void;
};
export const TableTopBar = ({
  currentTable,
  setCurrentTable,
}: TableTopBarProps) => {
  return (
    <TopBar>
      <View className={"flex-row items-center"}>
        <Text className={"flex-1 text-xl font-bold"}>Mesa</Text>
      </View>
      <TextInput
        mode="outlined"
        label="Mesa:"
        value={currentTable}
        onChangeText={setCurrentTable}
        style={{ marginBottom: 8 }}
      />
    </TopBar>
  );
};
