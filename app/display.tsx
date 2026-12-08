import React from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator } from "react-native-paper";

import { useApi } from "@/hooks/useApi";
import { Order, OrderStatus } from "@/types";
import { useQuery } from "@tanstack/react-query";

const DISPLAY_STATUSES: OrderStatus[] = [
  "PREPARING",
  "PREPARED",
];

const DisplayScreen = () => {
  const isFocused = useIsFocused();
  const { width } = useWindowDimensions();
  const { getOrders } = useApi();

  const { data, isLoading } = useQuery({
    queryKey: ["display-orders"],
    queryFn: async () => getOrders({ status: DISPLAY_STATUSES }),
    refetchInterval: isFocused ? 5000 : false,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });

  const orders: Order[] = data ?? [];

  const ready = orders.filter((o) => o.last_status?.status === "PREPARED");
  const preparing = orders.filter((o) => o.last_status?.status === "PREPARING");

  // Dynamic sizing for a TV viewed from afar.
  const titleSize = Math.max(36, Math.round(width / 22));
  const sectionTitleSize = Math.max(28, Math.round(width / 30));
  const orderIdSize = Math.max(48, Math.round(width / 16));
  const pillPaddingH = Math.max(16, Math.round(width / 60));
  const pillPaddingV = Math.max(8, Math.round(width / 80));
  const gap = Math.max(12, Math.round(width / 80));

  const renderIds = (items: Order[], accent: string, text: string) => {
    if (items.length === 0) {
      return (
        <Text
          style={{
            color: "rgba(255,255,255,0.4)",
            fontSize: sectionTitleSize * 0.7,
            textAlign: "center",
            marginTop: gap * 2,
          }}
        >
          Sin pedidos
        </Text>
      );
    }
    return (
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "center",
          gap,
        }}
      >
        {items.map((order) => (
          <View
            key={order.id}
            style={{
              backgroundColor: accent,
              borderRadius: 16,
              paddingHorizontal: pillPaddingH,
              paddingVertical: pillPaddingV,
              minWidth: orderIdSize * 1.6,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text
              style={{
                color: text,
                fontSize: orderIdSize,
                fontWeight: "900",
                fontVariant: ["tabular-nums"],
              }}
            >
              #{order.order_number || order.id}
            </Text>
          </View>
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0b0b0f" }}>
      <StatusBar hidden />
      <View style={{ flex: 1, paddingHorizontal: 32, paddingVertical: 24 }}>
        <Text
          style={{
            color: "#ffffff",
            fontSize: titleSize,
            fontWeight: "900",
            textAlign: "center",
            marginBottom: 24,
            letterSpacing: 1,
          }}
        >
          PeñApp
        </Text>

        {isLoading && orders.length === 0 ? (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <ActivityIndicator size="large" color="#ffffff" />
          </View>
        ) : (
          <View style={{ flex: 1, flexDirection: "row", gap: 32 }}>
            {/* Ready */}
            <View style={{ flex: 1 }}>
              <View
                style={{
                  backgroundColor: "#16a34a",
                  borderRadius: 12,
                  paddingVertical: 12,
                  marginBottom: 20,
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    color: "#ffffff",
                    fontSize: sectionTitleSize,
                    fontWeight: "900",
                    letterSpacing: 1,
                  }}
                >
                  LISTOS PARA RETIRAR
                </Text>
              </View>
              {renderIds(ready, "#22c55e", "#052e16")}
            </View>

            {/* Preparing */}
            <View style={{ flex: 1 }}>
              <View
                style={{
                  backgroundColor: "#ca8a04",
                  borderRadius: 12,
                  paddingVertical: 12,
                  marginBottom: 20,
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    color: "#ffffff",
                    fontSize: sectionTitleSize,
                    fontWeight: "900",
                    letterSpacing: 1,
                  }}
                >
                  EN PREPARACIÓN
                </Text>
              </View>
              {renderIds(preparing, "#eab308", "#422006")}
            </View>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

export default DisplayScreen;
