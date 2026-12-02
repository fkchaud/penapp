import React, { useContext, useEffect } from "react";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AuthContext } from "@/app/_layout";
import { ClientContext } from "@/contexts/ClientContext";
import { useIsFocused, useRouter } from "expo-router";

export default function Logout() {
  const isFocused = useIsFocused();
  const auth = useContext(AuthContext);
  const clientCtx = useContext(ClientContext);
  const router = useRouter();
  useEffect(() => {
    if (!isFocused) return;
    (async () => {
      await Promise.allSettled([ auth?.logout() , clientCtx?.clearClient() ]);
      router.replace("/");
    })();
  }, [isFocused]);
  return (
    <SafeAreaView>
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text>Cerrando sesión...</Text>
      </View>
    </SafeAreaView>
  );
}
