import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, HelperText, TextInput } from "react-native-paper";
import React, {StrictMode, useContext, useEffect, useState} from "react";
import { useRouter } from "expo-router";
import { AuthContext, WaiterContext, WaiterContextType } from "@/app/_layout";
import { ClientContext, ClientContextType } from "@/contexts/ClientContext";
import { useApi } from "@/hooks/useApi";
import { StaffMember } from "@/hooks/useApi";
import { UserRole } from "@/types";

const Index = () => {
  const router = useRouter();
  const auth = useContext(AuthContext);
  const clientCtx = useContext(ClientContext) as ClientContextType;
  const { clearWaiter } = useContext(WaiterContext) as WaiterContextType;
  const { getStaff } = useApi();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(false);

  // client form state
  const [clientName, setClientName] = useState("");
  const [clientTable, setClientTable] = useState<string>("");
  const [clientWhatsapp, setClientWhatsapp] = useState("");
  const [clientError, setClientError] = useState("");

  useEffect(() => {
    // No redirigir hasta que los contextos persistidos estén hidratados.
    if (auth?.loading || clientCtx.loading) return;
    if (auth?.user) {
      const role = auth.actingRole;
      if (role === UserRole.Chef) router.replace("/chef/orders");
      else if (role === UserRole.Cashier || role === UserRole.Manager)
        router.replace("/cashier/orders");
      else router.replace("/waiter/take_order");
      return;
    }
    if (clientCtx.client) {
      router.replace("/client/orders");
      return;
    }
    (async () => {
      try {
        const s = await getStaff();
        setStaff(s ?? []);
      } catch (e) {
        console.error(e);
      }
    })();
    // getStaff se crea en cada render de useApi(); sólo se necesita al entrar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth?.loading, auth?.user, auth?.actingRole, clientCtx.loading, clientCtx.client, router]);

  const handleLogin = async () => {
    setError("");
    if (!selected) {
      setError("Seleccioná tu nombre");
      return;
    }
    if (!pin) {
      setError("Ingresá el PIN");
      return;
    }
    setLoading(true);
    try {
      await auth?.login(selected, pin);
      // El contexto todavía no se re-renderizó: usamos el rol de la lista.
      const role = staff.find((s) => s.name === selected)?.role ?? "waiter";
      switch (role) {
        case "waiter":
          router.replace("/waiter/orders");
          break;
        case "cashier":
          router.replace("/cashier/orders");
          break;
        case "chef":
          router.replace("/chef/orders");
          break;
        case "manager":
          router.replace("/admin")
          break;
      }
    } catch (e: any) {
      setError(e?.message ?? "Error de login");
    } finally {
      setLoading(false);
    }
  };

  const handleClientEnter = async () => {
    setClientError("");
    if (!clientName.trim()) {
      setClientError("Ingresá tu nombre");
      return;
    }
    const clientId =
      (globalThis.crypto && "randomUUID" in globalThis.crypto
        ? globalThis.crypto.randomUUID()
        : Math.random().toString(36).slice(2) + Date.now().toString(36));
    // Entrar como cliente descarta cualquier sesión de mozo en el dispositivo.
    await clearWaiter();
    clientCtx.setClient({
      clientId,
      name: clientName.trim(),
      table: clientTable,
      whatsapp: clientWhatsapp.trim() || undefined,
    });
    router.replace("/client/order");
  };

  if (auth?.loading || clientCtx.loading) {
    return (
      <SafeAreaView>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <Text>Cargando...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (auth?.user || clientCtx?.client) return null;

  return (
    <StrictMode>
      <SafeAreaView className={"flex"}>
        <View className={"flex"} style={{ padding: 16 }}>
          <Text style={{ fontSize: 22, fontWeight: "bold", marginBottom: 12 }}>
            PeñApp
          </Text>

          {/* Cliente */}
          <View>
            <Text style={{ fontSize: 18, fontWeight: "bold", marginBottom: 8 }}>
              Soy cliente
            </Text>
            <TextInput
              mode="outlined"
              label="Tu nombre"
              value={clientName}
              onChangeText={setClientName}
              style={{ marginBottom: 8 }}
            />
            <Text style={{ marginBottom: 4 }}>Mesa (opcional):</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 8 }}>
              <TextInput
                mode="outlined"
                label="Mesa:"
                value={clientTable}
                onChangeText={setClientTable}
                style={{ marginBottom: 4 }}
              />
            </View>
            <TextInput
              mode="outlined"
              label="WhatsApp (opcional)"
              value={clientWhatsapp}
              onChangeText={setClientWhatsapp}
              keyboardType="phone-pad"
              style={{ marginBottom: 8 }}
            />
            {clientError ? (
              <HelperText type="error" visible>
                {clientError}
              </HelperText>
            ) : null}
            <Button
              mode="contained"
              onPress={handleClientEnter}
              style={{ marginBottom: 16 }}
            >
              Entrar como cliente
            </Button>
          </View>

          <hr/>

          {/* Staff */}
          <View className={"flex-1 flex"}>
            <Text style={{ fontSize: 18, fontWeight: "bold", marginBottom: 8 }}>
              Soy staff
            </Text>
            <Text style={{ marginBottom: 8 }}>Seleccioná tu nombre:</Text>
            <ScrollView className={"flex-1"} style={{ marginBottom: 12 }}>
              {staff.map((s) => (
                <Button
                  key={s.name}
                  mode={selected === s.name ? "contained" : "outlined"}
                  onPress={() => setSelected(s.name)}
                  style={{ marginBottom: 4 }}
                >
                  {s.name} ({s.role})
                </Button>
              ))}
            </ScrollView>
            <TextInput
              mode="outlined"
              label="PIN"
              value={pin}
              onChangeText={setPin}
              secureTextEntry
              keyboardType="numeric"
              maxLength={8}
              style={{ marginBottom: 12 }}
            />
            {error ? (
              <HelperText type="error" visible>
                {error}
              </HelperText>
            ) : null}
            <Button
              mode="contained"
              onPress={handleLogin}
              loading={loading}
              disabled={loading}
            >
              Entrar
            </Button>
          </View>
        </View>
      </SafeAreaView>
    </StrictMode>
  );
};

export default Index;
