import { useContext, useEffect, useState } from "react";
import { useIsFocused } from "expo-router";
import { Text, View } from "react-native";
import { TopBar } from "@/components/TopBar";
import {ClientContext} from "@/contexts/ClientContext";
import {TextInput} from "react-native-paper";

type TableTopBarProps = {
  setCurrentTable: (table: string) => void;
};
export const TableTopBar = ({
  setCurrentTable,
}: TableTopBarProps) => {
  const isFocused = useIsFocused();
  const clientCtx = useContext(ClientContext);
  const [table, setTable] = useState<string>("");

  useEffect(() => {
    if (!table && clientCtx?.client?.table)
      setTable(clientCtx.client.table)
  }, [isFocused, clientCtx?.client]);

  useEffect(() => {
    setCurrentTable(table);
  }, [table]);

  return (
    <TopBar>
      <View className={"flex-row items-center"}>
        <Text className={"flex-1 text-xl font-bold"}>Mesa</Text>
      </View>
      <TextInput
        mode="outlined"
        label="Mesa:"
        value={table}
        onChangeText={setTable}
        style={{ marginBottom: 8 }}
      />
    </TopBar>
  );
};
