import { OrderStatus } from "@/types";

export type ClientStatusMeta = {
  label: string;
  icon: string;
  iconColor: string;
  pillBgClassName: string;
  pillTextClassName: string;
  accentClassName: string;
  calloutClassName?: string;
  calloutTextClassName?: string;
  message?: string;
};

export const CLIENT_STATUS_META: Record<OrderStatus, ClientStatusMeta> = {
  PLACED: {
    label: "Tomado",
    icon: "clock-outline",
    iconColor: "#92400e",
    pillBgClassName: "bg-amber-100",
    pillTextClassName: "text-amber-900",
    accentClassName: "bg-amber-400",
    calloutClassName: "bg-amber-50 border-amber-200",
    calloutTextClassName: "text-amber-900",
    message:
      "Acercate a la caja para pagar (efectivo) o mostrar el comprobante de transferencia (alias: seminario.mendoza)." +
      " Podés editar o cancelar el pedido hasta que se confirme el pago.",
  },
  ACCEPTED: {
    label: "Pago confirmado",
    icon: "check-circle-outline",
    iconColor: "#075985",
    pillBgClassName: "bg-sky-100",
    pillTextClassName: "text-sky-900",
    accentClassName: "bg-sky-400",
    calloutClassName: "bg-sky-50 border-sky-200",
    calloutTextClassName: "text-sky-900",
    message: "Pago confirmado. Ya estamos con tu pedido.",
  },
  PREPARING: {
    label: "Preparando",
    icon: "chef-hat",
    iconColor: "#9a3412",
    pillBgClassName: "bg-orange-100",
    pillTextClassName: "text-orange-900",
    accentClassName: "bg-orange-400",
  },
  PREPARED: {
    label: "Listo para retirar",
    icon: "silverware-fork-knife",
    iconColor: "#065f46",
    pillBgClassName: "bg-emerald-100",
    pillTextClassName: "text-emerald-900",
    accentClassName: "bg-emerald-400",
    calloutClassName: "bg-emerald-50 border-emerald-200",
    calloutTextClassName: "text-emerald-900",
    message: "Tu pedido está listo. Ya se acercará un mozo a llevártelo.",
  },
  PICKED_UP: {
    label: "Retirado",
    icon: "walk",
    iconColor: "#115e59",
    pillBgClassName: "bg-teal-100",
    pillTextClassName: "text-teal-900",
    accentClassName: "bg-teal-400",
    calloutClassName: "bg-teal-50 border-teal-200",
    calloutTextClassName: "text-teal-900",
    message: "El mozo está en camino.",
  },
  DELIVERED: {
    label: "Entregado",
    icon: "check-decagram",
    iconColor: "#166534",
    pillBgClassName: "bg-green-100",
    pillTextClassName: "text-green-900",
    accentClassName: "bg-green-400",
    message: "Pedido entregado. ¡Que lo disfrutes!",
  },
  REJECTED: {
    label: "Rechazado",
    icon: "close-circle-outline",
    iconColor: "#991b1b",
    pillBgClassName: "bg-red-100",
    pillTextClassName: "text-red-900",
    accentClassName: "bg-red-400",
    calloutClassName: "bg-red-50 border-red-200",
    calloutTextClassName: "text-red-900",
    message: "El pedido fue rechazado. Consultá en la caja.",
  },
  CANCELED: {
    label: "Cancelado",
    icon: "cancel",
    iconColor: "#57534e",
    pillBgClassName: "bg-stone-200",
    pillTextClassName: "text-stone-700",
    accentClassName: "bg-stone-400",
    calloutClassName: "bg-stone-100 border-stone-200",
    calloutTextClassName: "text-stone-600",
    message: "Cancelaste este pedido.",
  },
};

export const CLIENT_ACTIVE_STATUSES: OrderStatus[] = [
  "PLACED",
  "ACCEPTED",
  "PREPARING",
  "PREPARED",
  "PICKED_UP",
];

export const CLIENT_INACTIVE_STATUSES: OrderStatus[] = [
  "REJECTED",
  "DELIVERED",
  "CANCELED",
];

export const CLIENT_PROGRESS_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "PLACED", label: "Recibido" },
  { status: "ACCEPTED", label: "Pagado" },
  { status: "PREPARING", label: "Preparando" },
  { status: "PREPARED", label: "Listo" },
  { status: "PICKED_UP", label: "Retirado" },
];

export const clientProgressIndex = (status: OrderStatus): number => {
  if (status === "DELIVERED") return CLIENT_PROGRESS_STEPS.length - 1;
  return CLIENT_PROGRESS_STEPS.findIndex((step) => step.status === status);
};
