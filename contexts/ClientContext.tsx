import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AsyncStorage } from "expo-sqlite/kv-store";

export type ClientInfo = {
  clientId: string;
  name: string;
  table?: string;
  whatsapp?: string;
};

export type ClientContextType = {
  client: ClientInfo | null;
  setClient: (c: ClientInfo | null) => void;
  clearClient: () => Promise<void>;
  loading: boolean;
};

export const ClientContext = createContext<ClientContextType | null>(null);

const persistClient = async (c: ClientInfo | null) => {
  if (!c) {
    await Promise.allSettled([
      AsyncStorage.removeItem("client_id"),
      AsyncStorage.removeItem("client_name"),
      AsyncStorage.removeItem("client_table"),
      AsyncStorage.removeItem("client_whatsapp"),
    ]);
    return;
  }
  const promises: Promise<any>[] = [];
  promises.push(AsyncStorage.setItem("client_id", c.clientId));
  promises.push(AsyncStorage.setItem("client_name", c.name));
  if (c.table) promises.push(AsyncStorage.setItem("client_table", String(c.table)));
  else promises.push(AsyncStorage.removeItem("client_table"));
  if (c.whatsapp) promises.push(AsyncStorage.setItem("client_whatsapp", c.whatsapp));
  else promises.push(AsyncStorage.removeItem("client_whatsapp"));
  await Promise.allSettled(promises);
};

export const ClientProvider = ({ children }: { children: React.ReactNode }) => {
  const [client, setClientState] = useState<ClientInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const id = await AsyncStorage.getItem("client_id");
        const name = await AsyncStorage.getItem("client_name");
        const table = await AsyncStorage.getItem("client_table");
        const whatsapp = await AsyncStorage.getItem("client_whatsapp");
        if (id && name) {
          setClientState({
            clientId: id,
            name,
            table: table ? table : undefined,
            whatsapp: whatsapp || undefined,
          });
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const setClient = useCallback((c: ClientInfo | null) => {
    setClientState(c);
    void persistClient(c);
  }, []);

  const clearClient = useCallback(async () => {
    setClientState(null);
    await persistClient(null);
  }, []);

  return (
    <ClientContext.Provider value={{ client, setClient, clearClient, loading }}>
      {children}
    </ClientContext.Provider>
  );
};

export const useClient = () => {
  const ctx = useContext(ClientContext);
  if (!ctx) throw new Error("useClient must be used within ClientProvider");
  return ctx;
};
