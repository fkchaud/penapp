import React, { useContext, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AuthContext } from "@/app/_layout";
import { ClientContext, ClientContextType } from "@/contexts/ClientContext";
import { Button } from "@/components/Button";
import { useIsFocused, useRouter } from "expo-router";

const DANGER = "#C62828";
const DANGER_BG = "#FDECEA";

export default function Logout() {
  const isFocused = useIsFocused();
  const auth = useContext(AuthContext);
  const clientCtx = useContext(ClientContext) as ClientContextType;
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const isClient = !!clientCtx.client && !auth?.user;

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace(isClient ? "/client/orders" : "/");
  };

  const confirmLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await Promise.allSettled([auth?.logout(), clientCtx?.clearClient()]);
      router.replace("/");
    } finally {
      setLoggingOut(false);
    }
  };

  if (auth?.loading || clientCtx.loading) {
    return (
      <SafeAreaView style={{ flex: 1 }}>
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <ActivityIndicator size="large" />
          <Text style={{ marginTop: 12 }}>Cargando...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["bottom", "left", "right"]}>
      <View style={{ flex: 1, justifyContent: "center", padding: 16 }}>
        <View style={{ backgroundColor: "white", padding: 16, borderRadius: 8 }}>
          <Text
            style={{
              fontSize: 22,
              fontWeight: "bold",
              textAlign: "center",
              marginBottom: 8,
            }}
          >
            Cerrar sesión
          </Text>

          {isClient ? (
            // Cartel de advertencia para clientes: se pierden sus pedidos.
            <View
              style={{
                backgroundColor: DANGER_BG,
                borderColor: DANGER,
                borderWidth: 3,
                borderRadius: 8,
                padding: 12,
                marginVertical: 12,
              }}
            >
              <Text
                style={{
                  color: DANGER,
                  fontWeight: "bold",
                  fontSize: 18,
                  textAlign: "center",
                  marginBottom: 6,
                }}
              >
                ⚠️ ATENCIÓN
              </Text>
              <Text
                style={{
                  color: DANGER,
                  fontWeight: "bold",
                  fontSize: 16,
                  textAlign: "center",
                }}
              >
                Si cerrás sesión no vas a poder volver a ver tus pedidos.
                Quedarán borrados de este dispositivo y no hay forma de
                recuperarlos.
              </Text>
            </View>
          ) : (
            <Text style={{ textAlign: "center", marginBottom: 12 }}>
              ¿Querés cerrar tu sesión?
            </Text>
          )}

          <Button
            mode="contained"
            buttonColor={DANGER}
            textColor="white"
            onPress={confirmLogout}
            loading={loggingOut}
            disabled={loggingOut || !isFocused}
            style={{ marginBottom: 8 }}
          >
            Cerrar sesión
          </Button>
          <Button mode="outlined" onPress={goBack} disabled={loggingOut}>
            Volver
          </Button>
        </View>
      </View>
    </SafeAreaView>
  );
}
