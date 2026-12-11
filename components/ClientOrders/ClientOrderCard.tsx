import { Text, View } from "react-native";
import { Icon } from "react-native-paper";

import { Button } from "@/components/Button";
import { PaymentMethodIcon, PaymentMethodLabel } from "@/components/OrderCard";
import {
  CLIENT_PROGRESS_STEPS,
  CLIENT_STATUS_META,
  clientProgressIndex,
} from "@/components/ClientOrders/clientOrderStatus";
import { Order } from "@/types";

export type ClientOrderCardProps = {
  order: Order;
  inactive?: boolean;
  onEdit?: (order: Order) => void;
  onCancel?: (order: Order) => void;
};

const formatPesos = (value: number): string => {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  return `$${rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
};

/** Nombre visible de un ítem de pedido, marcando los de borrado lógico. */
const itemLabel = (item: { name: string; is_active?: boolean }): string =>
  item.is_active === false ? `${item.name} (eliminado)` : item.name;

const formatMoment = (iso: string): string | null => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;

  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const time = `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;

  if (date.toDateString() === now.toDateString()) return `Hoy ${time}`;
  if (date.toDateString() === yesterday.toDateString()) return `Ayer ${time}`;
  return `${date.getDate()}/${date.getMonth() + 1} ${time}`;
};

const MetaPill = ({ icon, text }: { icon: string; text: string }) => (
  <View className="flex-row items-center gap-1">
    <Icon size={14} source={icon} color="#78716c" />
    <Text className="text-xs text-stone-500">{text}</Text>
  </View>
);

const GroupLabel = ({ icon, text }: { icon: string; text: string }) => (
  <View className="flex-row items-center gap-1.5">
    <Icon size={15} source={icon} color="#78716c" />
    <Text className="text-[11px] font-semibold uppercase tracking-widest text-stone-500">
      {text}
    </Text>
  </View>
);

const LineItem = ({
  quantity,
  name,
  lineTotal,
}: {
  quantity: number;
  name: string;
  lineTotal: number;
}) => (
  <View className="flex-row items-center gap-2.5">
    <View className="h-6 min-w-[28px] items-center justify-center rounded-md bg-stone-100 px-1">
      <Text className="text-xs font-bold text-stone-600">{quantity}×</Text>
    </View>
    <Text className="flex-1 text-[15px] text-stone-800" numberOfLines={2}>
      {name}
    </Text>
    <Text
      className="text-sm text-stone-500"
      style={{ fontVariant: ["tabular-nums"] }}
    >
      {formatPesos(lineTotal)}
    </Text>
  </View>
);

/** Tarjeta grande y autocontenida del cliente: detalle + acciones, sin modal. */
export const ClientOrderCard = ({
  order,
  inactive = false,
  onEdit,
  onCancel,
}: ClientOrderCardProps) => {
  const status = order.last_status?.status;
  const meta = status ? CLIENT_STATUS_META[status] : undefined;
  if (!meta || !status) return null;

  const paymentLabel =
    PaymentMethodLabel[order.payment_type] ?? "Sin especificar";
  const paymentIcon = PaymentMethodIcon[order.payment_type];
  const progressIndex = clientProgressIndex(status);
  const showProgress = progressIndex >= 0;
  const moment = formatMoment(order.last_status?.created_at ?? "");
  const hasItems =
    order.foods.length + order.drinks.length + (order.extras?.length ?? 0) > 0;

  return (
    <View
      className={`overflow-hidden rounded-2xl border border-stone-200 shadow-sm ${
        inactive ? "bg-stone-50" : "bg-white"
      }`}
    >
      <View className={`h-1.5 w-full ${meta.accentClassName}`} />

      <View className="gap-4 p-4">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1 gap-1">
            <Text className="text-[11px] font-semibold uppercase tracking-widest text-stone-400">
              Pedido
            </Text>
            <Text
              selectable
              className="text-3xl font-extrabold leading-9 text-stone-900"
            >
              {order.order_number ? `#${order.order_number}` : "S/N"}
            </Text>
            <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1">
              {order.table ? (
                <MetaPill icon="table-furniture" text={`Mesa ${order.table}`} />
              ) : null}
              {moment ? (
                <MetaPill icon="clock-outline" text={`Actualizado ${moment}`} />
              ) : null}
            </View>
          </View>

          <View
            className={`shrink-0 flex-row items-center gap-1.5 rounded-full px-3 py-1.5 ${meta.pillBgClassName}`}
          >
            <Icon size={15} source={meta.icon} color={meta.iconColor} />
            <Text className={`text-xs font-semibold ${meta.pillTextClassName}`}>
              {meta.label}
            </Text>
          </View>
        </View>

        {showProgress ? (
          <View className="gap-1.5">
            <View className="flex-row gap-1">
              {CLIENT_PROGRESS_STEPS.map((step, index) => (
                <View
                  key={step.status}
                  className={`h-1.5 flex-1 rounded-full ${
                    index <= progressIndex
                      ? meta.accentClassName
                      : "bg-stone-200"
                  }`}
                />
              ))}
            </View>
            <Text className="text-xs text-stone-500">
              {status === "DELIVERED"
                ? "Pedido entregado"
                : `Paso ${progressIndex + 1} de ${
                    CLIENT_PROGRESS_STEPS.length
                  } · ${CLIENT_PROGRESS_STEPS[progressIndex].label}`}
            </Text>
          </View>
        ) : null}

        {meta.message ? (
          <View
            className={`flex-row items-start gap-2 rounded-xl border p-3 ${
              meta.calloutClassName ?? ""
            }`}
          >
            <Icon size={17} source={meta.icon} color={meta.iconColor} />
            <Text
              className={`flex-1 text-sm leading-5 ${
                meta.calloutTextClassName ?? ""
              }`}
            >
              {meta.message}
            </Text>
          </View>
        ) : null}

        <View className="gap-3">
          {hasItems ? (
            <>
              {order.foods.length > 0 ? (
                <View className="gap-2">
                  <GroupLabel icon="silverware-fork-knife" text="Comida" />
                  {order.foods.map(({ food, quantity }) => (
                    <LineItem
                      key={`food-${food.id}`}
                      quantity={quantity}
                      name={itemLabel(food)}
                      lineTotal={quantity * food.price}
                    />
                  ))}
                </View>
              ) : null}

              {order.drinks.length > 0 ? (
                <View className="gap-2">
                  <GroupLabel icon="cup-outline" text="Bebidas" />
                  {order.drinks.map(({ drink, quantity }) => (
                    <LineItem
                      key={`drink-${drink.id}`}
                      quantity={quantity}
                      name={itemLabel(drink)}
                      lineTotal={quantity * drink.price}
                    />
                  ))}
                </View>
              ) : null}

              {(order.extras ?? []).length > 0 ? (
                <View className="gap-2">
                  <GroupLabel icon="plus-circle-outline" text="Agregados" />
                  {(order.extras ?? []).map(({ extra, quantity }) => (
                    <LineItem
                      key={`extra-${extra.id}`}
                      quantity={quantity}
                      name={itemLabel(extra)}
                      lineTotal={quantity * extra.price}
                    />
                  ))}
                </View>
              ) : null}
            </>
          ) : (
            <Text className="text-sm text-stone-500">
              Este pedido no tiene ítems.
            </Text>
          )}

          {order.comment?.trim() ? (
            <View className="flex-row items-start gap-2 rounded-xl bg-stone-50 p-3">
              <Icon size={16} source="message-text-outline" color="#78716c" />
              <View className="flex-1 gap-0.5">
                <Text className="text-[11px] font-semibold uppercase tracking-widest text-stone-400">
                  Comentario
                </Text>
                <Text className="text-sm italic text-stone-600">
                  {order.comment}
                </Text>
              </View>
            </View>
          ) : null}
        </View>

        <View className="flex-row items-center justify-between gap-3 border-t border-stone-100 pt-3">
          <View>
            <Text className="text-[11px] font-semibold uppercase tracking-widest text-stone-400">
              Total
            </Text>
            <Text
              selectable
              className="text-2xl font-extrabold text-stone-900"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {formatPesos(order.total_price)}
            </Text>
          </View>
          <View className="flex-row items-center gap-2 rounded-full bg-stone-50 px-3 py-1.5">
            {paymentIcon ? (
              <Icon
                size={17}
                source={paymentIcon.name}
                color={paymentIcon.lightColor}
              />
            ) : null}
            <Text className="text-sm font-medium text-stone-600">
              {paymentLabel}
            </Text>
          </View>
        </View>
      </View>

      {status === "PLACED" && onEdit && onCancel ? (
        <View className="flex-row gap-2 border-t border-stone-100 bg-stone-50/60 px-4 py-3">
          <Button
            mode="outlined"
            icon="pencil-outline"
            style={{ flex: 1 }}
            contentStyle={{ minHeight: 44 }}
            onPress={() => onEdit(order)}
          >
            Editar
          </Button>
          <Button
            mode="text"
            icon="close-circle-outline"
            textColor="#b91c1c"
            style={{ flex: 1 }}
            contentStyle={{ minHeight: 44 }}
            onPress={() => onCancel(order)}
          >
            Cancelar
          </Button>
        </View>
      ) : null}
    </View>
  );
};

export default ClientOrderCard;
