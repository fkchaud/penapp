import { useContext, useState } from "react";
import {
  Modal,
  SafeAreaView,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { HelperText, TextInput } from "react-native-paper";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/Button";
import { useRouter } from "expo-router";
import { AuthContext } from "@/app/_layout";
import { useApi } from "@/hooks/useApi";

import { Extra } from "@/types";

type Mode = "list" | "form";

/**
 * Catálogo de agregados. A diferencia de comidas/bebidas no tienen stock ni
 * packs: sólo nombre y precio (0 = sin cargo).
 */
export default function AdminExtras() {
  const router = useRouter();
  const auth = useContext(AuthContext);
  const api = useApi();
  const queryClient = useQueryClient();

  const { data: extrasData } = useQuery({
    // Clave separada del catálogo de toma de pedidos: acá se incluyen los
    // ítems con borrado lógico para poder reactivarlos.
    queryKey: ["extras", "admin"],
    queryFn: api.getAllExtras,
  });
  const extras: Extra[] = extrasData ?? [];

  const { width } = useWindowDimensions();
  const columns = width >= 1920 ? 4 : width >= 1200 ? 3 : width >= 768 ? 2 : 1;
  const [mode, setMode] = useState<Mode>("list");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Extra | null>(null);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [icon, setIcon] = useState("");

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["extras"] });

  if (auth?.user?.role !== "manager") {
    return (
      <SafeAreaView>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <Text>Acceso restringido a encargados.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const resetForm = () => {
    setName("");
    setPrice("");
    setIcon("");
    setEditingId(null);
  };

  const openNew = () => {
    resetForm();
    setMode("form");
    setMessage("");
  };

  const openEdit = (extra: Extra) => {
    setEditingId(extra.id);
    setName(extra.name ?? "");
    setPrice(String(extra.price ?? ""));
    setIcon(extra.icon ?? "");
    setMode("form");
    setMessage("");
  };

  const handleSave = async () => {
    setMessage("");
    if (!name.trim()) {
      setMessage("Falta el nombre");
      return;
    }
    setLoading(true);
    try {
      const body = {
        name: name.trim(),
        price: Math.max(0, parseInt(price || "0", 10) || 0),
        icon: icon.trim(),
      };
      if (editingId) {
        await api.updateExtra(editingId, body);
      } else {
        await api.createExtra(body);
      }
      setMessage(editingId ? "Agregado actualizado" : "Agregado creado");
      resetForm();
      setMode("list");
      void refresh();
    } catch (e: any) {
      setMessage("Error: " + (e?.message ?? e));
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = async () => {
    const extra = pendingDelete;
    setPendingDelete(null);
    if (!extra) return;
    setLoading(true);
    setMessage("");
    try {
      await api.deleteExtra(extra.id);
      setMessage(`Desactivado: ${extra.name}`);
      void refresh();
    } catch (e: any) {
      setMessage("Error: " + (e?.message ?? e));
    } finally {
      setLoading(false);
    }
  };

  const handleReactivate = async (extra: Extra) => {
    setLoading(true);
    setMessage("");
    try {
      await api.setExtraActive(extra.id, true);
      setMessage(`Reactivado: ${extra.name}`);
      void refresh();
    } catch (e: any) {
      setMessage("Error: " + (e?.message ?? e));
    } finally {
      setLoading(false);
    }
  };

  if (mode === "form") {
    return (
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
          <Button
            mode="outlined"
            onPress={() => {
              resetForm();
              setMode("list");
            }}
            style={{ marginBottom: 12 }}
          >
            Cancelar
          </Button>
          <Text style={{ fontSize: 20, fontWeight: "bold", marginBottom: 12 }}>
            {editingId ? "Editar agregado" : "Nuevo agregado"}
          </Text>
          <TextInput
            mode="outlined"
            label="Nombre"
            value={name}
            onChangeText={setName}
            style={{ marginBottom: 8 }}
          />
          <TextInput
            mode="outlined"
            label="Precio (0 = sin cargo)"
            value={price}
            onChangeText={setPrice}
            keyboardType="numeric"
            style={{ marginBottom: 8 }}
          />
          <TextInput
            mode="outlined"
            label="Icono (opcional)"
            value={icon}
            onChangeText={setIcon}
            style={{ marginBottom: 8 }}
          />

          <Button
            mode="contained"
            onPress={handleSave}
            loading={loading}
            disabled={loading}
            style={{ marginTop: 8 }}
          >
            {editingId ? "Guardar cambios" : "Crear agregado"}
          </Button>

          {message ? (
            <HelperText
              type={message.startsWith("Error") ? "error" : "info"}
              visible
            >
              {message}
            </HelperText>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
        <Button
          mode="outlined"
          onPress={() => router.back()}
          style={{ marginBottom: 12 }}
        >
          Volver
        </Button>
        <Text style={{ fontSize: 20, fontWeight: "bold", marginBottom: 12 }}>
          Agregados
        </Text>
        <Button mode="contained" onPress={openNew} style={{ marginBottom: 16 }}>
          + Agregar nuevo agregado
        </Button>

        <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4 }}>
          {extras.map((extra) => (
            <View
              key={extra.id ?? extra.name}
              style={{ width: `${100 / columns}%`, padding: 4 }}
            >
              <View
                style={{
                  borderWidth: 1,
                  borderColor: "#ddd",
                  borderRadius: 6,
                  padding: 10,
                  minHeight: 90,
                }}
              >
                <Text style={{ fontWeight: "bold", color: extra.is_active === false ? "#999" : undefined }}>
                  {extra.name}
                  {extra.is_active === false ? " (inactivo)" : ""}
                </Text>
                <Text style={{ fontSize: 13, color: "#555" }}>
                  {extra.price > 0 ? `$${extra.price}` : "Sin cargo"}
                </Text>
                <View style={{ flexDirection: "row", marginTop: 6, flexWrap: "wrap" }}>
                  <Button
                    mode="outlined"
                    compact
                    onPress={() => openEdit(extra)}
                    style={{ marginRight: 8 }}
                  >
                    Editar
                  </Button>
                  {extra.is_active === false ? (
                    <Button
                      mode="contained"
                      compact
                      onPress={() => handleReactivate(extra)}
                      disabled={loading}
                    >
                      Reactivar
                    </Button>
                  ) : (
                    <Button
                      mode="outlined"
                      compact
                      onPress={() => setPendingDelete(extra)}
                      disabled={loading}
                    >
                      Desactivar
                    </Button>
                  )}
                </View>
              </View>
            </View>
          ))}
        </View>

        {message ? (
          <HelperText
            type={message.startsWith("Error") ? "error" : "info"}
            visible
          >
            {message}
          </HelperText>
        ) : null}

        <Modal
          visible={!!pendingDelete}
          transparent
          animationType="fade"
          onRequestClose={() => setPendingDelete(null)}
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
                Confirmar desactivación
              </Text>
              <Text style={{ marginBottom: 16 }}>
                Se desactivará “{pendingDelete?.name}”. Deja de aparecer en la
                toma de pedidos, pero los pedidos existentes conservan sus
                líneas. Podés reactivarlo desde esta lista.
              </Text>
              <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
                <Button
                  mode="outlined"
                  onPress={() => setPendingDelete(null)}
                  style={{ marginRight: 8 }}
                >
                  Cancelar
                </Button>
                <Button
                  mode="contained"
                  onPress={confirmDelete}
                  loading={loading}
                  disabled={loading}
                >
                  Desactivar
                </Button>
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </SafeAreaView>
  );
}
