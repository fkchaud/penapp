import { TextInput } from "react-native-paper";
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
};
export const TableTopBar = ({
  currentTable,
  setCurrentTable,
  currentName,
  setCurrentName,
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
