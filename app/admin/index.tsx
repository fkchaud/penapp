import React, { useContext, useState } from "react";
import { Modal, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { HelperText } from "react-native-paper";
import { Button } from "@/components/Button";

import { AuthContext } from "@/app/_layout";
import { useApi } from "@/hooks/useApi";

const ADMIN_SECTIONS = [
  { key: "staff", label: "Usuarios (staff) y roles", route: "/admin/staff" },
  { key: "foods", label: "Comidas", route: "/admin/foods" },
  { key: "drinks", label: "Bebidas", route: "/admin/drinks" },
  { key: "extras", label: "Agregados", route: "/admin/extras" },
  { key: "tables", label: "Mesas (próximamente)", route: null },
  { key: "waiters", label: "Mozos y rangos de mesa (próximamente)", route: null },
  { key: "stock", label: "Stock inicial (próximamente)", route: null },
];

export default function AdminIndex() {
  const router = useRouter();
  const auth = useContext(AuthContext);
  const api = useApi();
  const queryClient = useQueryClient();

  const [confirmClearVisible, setConfirmClearVisible] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [message, setMessage] = useState("");

  // Conteo de pedidos cargados, para mostrarlo antes de confirmar. `null` =
  // todavía no sabemos cuántos hay (cargando o falló la lectura).
  const { data: ordersData } = useQuery({
    queryKey: ["orders", "admin-count"],
    queryFn: async () => api.getOrders(),
    enabled: auth?.user?.role === "manager",
    refetchOnMount: "always",
  });
  const orderCount = ordersData ? ordersData.length : null;

  if (auth?.user?.role !== "manager") {
    return (
      <SafeAreaView>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <Text>Acceso restringido a encargados.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const confirmClearOrders = async () => {
    setClearing(true);
    setMessage("");
    try {
      const deleted = await api.clearAllOrders();
      setConfirmClearVisible(false);
      setMessage(`Pedidos eliminados: ${deleted.orders}`);
      // Las listas y el stock derivado (remaining) cambian tras la limpieza.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["orders"] }),
        queryClient.invalidateQueries({ queryKey: ["foods"] }),
        queryClient.invalidateQueries({ queryKey: ["drinks"] }),
      ]);
    } catch (e: any) {
      setConfirmClearVisible(false);
      setMessage("Error: " + (e?.message ?? e));
    } finally {
      setClearing(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
        <Text style={{ fontSize: 22, fontWeight: "bold", marginBottom: 12 }}>
            Admin - carga de datos
        </Text>
        <Text style={{ marginBottom: 16, color: "#555" }}>
            Seleccioná qué querés cargar o editar.
        </Text>
        {ADMIN_SECTIONS.map((s) => (
          <Button
            key={s.key}
            mode="contained-tonal"
            onPress={() => s.route && router.push(s.route as any)}
            disabled={!s.route}
            style={{ marginBottom: 8 }}
          >
            {s.label}
          </Button>
        ))}
        <Button
          mode="contained"
          onPress={() => router.push("/display" as any)}
          style={{ marginTop: 8, marginBottom: 8 }}
        >
          Abrir pantalla TV (monitor)
        </Button>

        <View style={{ marginTop: 24 }}>
          <Text style={{ fontSize: 18, fontWeight: "bold", marginBottom: 8 }}>
            Pedidos de prueba
          </Text>
          <Text style={{ color: "#555", marginBottom: 8 }}>
            Borra todos los pedidos con sus líneas e historial de estados. No
            borra las comidas, bebidas, agregados ni el stock.
            {orderCount !== null
              ? ` Hay ${orderCount} pedido(s) cargado(s).`
              : ""}
          </Text>
          <Button
            mode="contained"
            buttonColor="#b3261e"
            disabled={orderCount === 0 || clearing}
            onPress={() => setConfirmClearVisible(true)}
          >
            Limpiar todos los pedidos
          </Button>
          {message ? (
            <HelperText type={message.startsWith("Error") ? "error" : "info"} visible>
              {message}
            </HelperText>
          ) : null}
        </View>

        <Modal
          visible={confirmClearVisible}
          transparent
          animationType="fade"
          onRequestClose={() => {
            if (!clearing) setConfirmClearVisible(false);
          }}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "rgba(0,0,0,0.5)",
              justifyContent: "center",
              alignItems: "center",
              padding: 16,
            }}
          >
            <View
              style={{
                backgroundColor: "white",
                borderRadius: 8,
                padding: 20,
                width: "100%",
                maxWidth: 400,
              }}
            >
              <Text style={{ fontSize: 18, fontWeight: "bold", marginBottom: 8 }}>
                Limpiar todos los pedidos
              </Text>
              <Text style={{ marginBottom: 16 }}>
                Se borrarán todos los pedidos
                {orderCount !== null ? ` (${orderCount} cargados)` : ""} con sus
                líneas de comida, bebida y agregados y su historial de estados.
                Es irreversible.{"\n\n"}
                No se borra el catálogo ni el stock: como el stock se calcula
                desde los pedidos, vuelve a quedar en la cantidad inicial.
              </Text>
              <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
                <Button
                  mode="outlined"
                  disabled={clearing}
                  onPress={() => setConfirmClearVisible(false)}
                  style={{ marginRight: 8 }}
                >
                  Cancelar
                </Button>
                <Button
                  mode="contained"
                  buttonColor="#b3261e"
                  onPress={confirmClearOrders}
                  loading={clearing}
                  disabled={clearing}
                >
                  Borrar todo
                </Button>
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </SafeAreaView>
  );
}
