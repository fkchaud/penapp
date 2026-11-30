import React, { useContext, useEffect } from "react";
import { SafeAreaView, Text, View } from "react-native";
import { AuthContext } from "@/app/_layout";
import { ClientContext } from "@/contexts/ClientContext";
import { useRouter } from "expo-router";

export default function Logout() {
  const auth = useContext(AuthContext);
  const clientCtx = useContext(ClientContext);
  const router = useRouter();
  useEffect(() => {
    (async () => {
      await Promise.allSettled([ auth?.logout() , clientCtx?.clearClient() ]);
      router.replace("/");
    })();
  }, []);
  return (
    <SafeAreaView>
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text>Cerrando sesión...</Text>
      </View>
    </SafeAreaView>
  );
}
