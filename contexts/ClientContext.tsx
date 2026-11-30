import React, { createContext, useContext, useEffect, useState } from "react";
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
};

export const ClientContext = createContext<ClientContextType | null>(null);

export const ClientProvider = ({ children }: { children: React.ReactNode }) => {
  const [client, setClientState] = useState<ClientInfo | null>(null);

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
      }
    })();
  }, []);

  const setClient = (c: ClientInfo | null) => {
    setClientState(c);
    (async () => {
      if (!c) {
        await AsyncStorage.removeItem("client_id");
        await AsyncStorage.removeItem("client_name");
        await AsyncStorage.removeItem("client_table");
        await AsyncStorage.removeItem("client_whatsapp");
      } else {
        await AsyncStorage.setItem("client_id", c.clientId);
        await AsyncStorage.setItem("client_name", c.name);
        if (c.table) await AsyncStorage.setItem("client_table", String(c.table));
        else await AsyncStorage.removeItem("client_table");
        if (c.whatsapp) await AsyncStorage.setItem("client_whatsapp", c.whatsapp);
        else await AsyncStorage.removeItem("client_whatsapp");
      }
    })();
  };

  const clearClient = async () => {
    setClient(null);
  };

  return (
    <ClientContext.Provider value={{ client, setClient, clearClient }}>
      {children}
    </ClientContext.Provider>
  );
};

export const useClient = () => {
  const ctx = useContext(ClientContext);
  if (!ctx) throw new Error("useClient must be used within ClientProvider");
  return ctx;
};
