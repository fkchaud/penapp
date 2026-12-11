import { useState } from "react";
import { Pressable, SectionList, Text, View } from "react-native";
import { Divider, Icon, IconButton } from "react-native-paper";
import { Extra, Item, QuantityByExtra, QuantityByItem } from "@/types";

/** Forma común mínima para pintar comidas, bebidas y agregados. */
type PickerItem = {
  id: number;
  name: string;
  price: number;
  /** Sólo comidas/bebidas controlan stock; los agregados no lo tienen. */
  remaining?: number;
  /** Borrado lógico: se muestra como "(eliminado)" y no se puede aumentar. */
  is_active?: boolean;
};

type SectionKey = "food" | "drink" | "extra";

type PickerSection = {
  key: SectionKey;
  title: string;
  icon: string;
  data: PickerItem[];
  selectedCount: number;
  trackStock: boolean;
  quantityById: Map<number, number>;
  addItemToOrder: (item: PickerItem, quantity: number) => void;
};

const quantityById = <T extends { id: number }>(map: Map<T, number>) =>
  new Map([...map.entries()].map(([item, quantity]) => [item.id, quantity]));

const totalSelected = <T,>(map: Map<T, number>) =>
  [...map.values()].reduce((sum, quantity) => sum + quantity, 0);

type BuyableItemProps = {
  item: PickerItem;
  addItemToOrder: (item: PickerItem, quantity: number) => void;
  quantity: number;
  trackStock: boolean;
};

const BuyableItem = ({
  item,
  addItemToOrder,
  quantity,
  trackStock,
}: BuyableItemProps) => {
  const removed = item.is_active === false;
  // Un ítem eliminado ya no se ofrece: se puede bajar o quitar pero no sumar,
  // sin importar el stock que le quedara.
  const soldOut = !removed && trackStock && (item.remaining ?? 0) <= 0;
  const atMax = !removed && trackStock && quantity + 1 > (item.remaining ?? 0);

  return (
    <View
      className={`flex-row items-center px-3 py-2 ${
        removed
          ? "opacity-60"
          : soldOut
            ? "opacity-40"
            : quantity > 0
              ? "bg-amber-50/60"
              : ""
      }`}
    >
      <View className={"flex-1 pr-2"}>
        <Text
          className={`text-[15px] font-medium ${
            removed ? "text-stone-400 line-through" : "text-stone-800"
          }`}
        >
          {item.name}
          {removed ? " (eliminado)" : ""}
        </Text>
        <Text className={"text-xs text-stone-500"}>
          {removed
            ? "Ya no está en el catálogo"
            : `${item.price > 0 ? `$${item.price}` : "Sin cargo"}${
                trackStock ? ` · Quedan ${item.remaining ?? 0}` : ""
              }`}
        </Text>
      </View>
      <View className={"flex-row items-center"}>
        <IconButton
          size={16}
          icon={"minus"}
          mode={quantity > 0 ? "contained-tonal" : "outlined"}
          onPress={() => addItemToOrder(item, quantity - 1)}
          disabled={soldOut || quantity <= 0}
          style={{ marginHorizontal: 0, marginVertical: 0 }}
          accessibilityLabel={`Quitar uno de ${item.name}`}
        />
        <Text className={"w-8 text-center text-base font-bold text-stone-800"}>
          {quantity}
        </Text>
        <IconButton
          size={16}
          icon={"plus"}
          mode={"contained-tonal"}
          onPress={() => addItemToOrder(item, quantity + 1)}
          disabled={soldOut || atMax || removed}
          style={{ marginHorizontal: 0, marginVertical: 0 }}
          accessibilityLabel={`Agregar uno de ${item.name}`}
        />
      </View>
    </View>
  );
};

type SectionHeaderProps = {
  section: PickerSection;
  collapsed: boolean;
  onToggle: () => void;
};

const SectionHeader = ({ section, collapsed, onToggle }: SectionHeaderProps) => (
  <Pressable
    onPress={onToggle}
    accessibilityRole={"button"}
    accessibilityState={{ expanded: !collapsed }}
    className={
      "flex-row items-center gap-2 border-y border-stone-200 bg-stone-100 px-3 py-2.5"
    }
  >
    <Icon
      source={collapsed ? "chevron-right" : "chevron-down"}
      size={22}
      color="#78716c"
    />
    <Icon source={section.icon} size={19} color="#95342C" />
    <Text className={"flex-1 text-lg font-bold text-stone-800"}>
      {section.title}
    </Text>
    {section.selectedCount > 0 && (
      <View className={"rounded-full bg-amber-600 px-2 py-0.5"}>
        <Text className={"text-xs font-bold text-white"}>
          {section.selectedCount}
        </Text>
      </View>
    )}
  </Pressable>
);

type FoodPickerProps = {
  foods: Item[];
  drinks: Item[];
  extras: Extra[];
  foodToOrder: QuantityByItem;
  drinksToOrder: QuantityByItem;
  extrasToOrder: QuantityByExtra;
  addFoodToOrder: (item: Item, quantity: number) => void;
  addDrinksToOrder: (item: Item, quantity: number) => void;
  addExtraToOrder: (item: Extra, quantity: number) => void;
};

export const FoodPicker = ({
  foods,
  drinks,
  extras,
  addFoodToOrder,
  addDrinksToOrder,
  addExtraToOrder,
  foodToOrder,
  drinksToOrder,
  extrasToOrder,
}: FoodPickerProps) => {
  const [collapsed, setCollapsed] = useState<Record<SectionKey, boolean>>({
    food: false,
    drink: false,
    extra: false,
  });
  const toggle = (key: SectionKey) =>
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));

  const sections: PickerSection[] = [
    {
      key: "food",
      title: "Comida",
      icon: "silverware-fork-knife",
      data: foods,
      selectedCount: totalSelected(foodToOrder),
      trackStock: true,
      quantityById: quantityById(foodToOrder),
      addItemToOrder: (item, quantity) =>
        addFoodToOrder(item as Item, quantity),
    },
    {
      key: "drink",
      title: "Bebida",
      icon: "cup-outline",
      data: drinks,
      selectedCount: totalSelected(drinksToOrder),
      trackStock: true,
      quantityById: quantityById(drinksToOrder),
      addItemToOrder: (item, quantity) =>
        addDrinksToOrder(item as Item, quantity),
    },
  ];

  if (extras.length > 0) {
    sections.push({
      key: "extra",
      title: "Agregados",
      icon: "plus-circle-outline",
      data: extras,
      selectedCount: totalSelected(extrasToOrder),
      trackStock: false,
      quantityById: quantityById(extrasToOrder),
      addItemToOrder: (item, quantity) =>
        addExtraToOrder(item as Extra, quantity),
    });
  }

  // Colapsar = dejar la sección sin datos; el header de SectionList se sigue
  // renderizando aunque `data` esté vacío.
  const visibleSections = sections.map((section) => ({
    ...section,
    data: collapsed[section.key] ? [] : section.data,
  }));

  return (
    <SectionList
      sections={visibleSections}
      keyExtractor={(item, index) => `${index}-${item.id}`}
      stickySectionHeadersEnabled={false}
      renderItem={({ item, section }) => (
        <BuyableItem
          item={item}
          quantity={section.quantityById.get(item.id) ?? 0}
          addItemToOrder={section.addItemToOrder}
          trackStock={section.trackStock}
        />
      )}
      renderSectionHeader={({ section }) => (
        <SectionHeader
          section={section}
          collapsed={collapsed[section.key]}
          onToggle={() => toggle(section.key)}
        />
      )}
      renderSectionFooter={({ section }) => {
        if (collapsed[section.key]) return null;
        if (section.data.length === 0) {
          return (
            <Text
              className={
                "bg-stone-50 px-4 py-3 text-sm italic text-stone-400"
              }
            >
              Sin ítems cargados.
            </Text>
          );
        }
        return <View className={"h-2 bg-stone-50"} />;
      }}
      ItemSeparatorComponent={Divider}
    />
  );
};
