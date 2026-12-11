export type OrderStatus =
  | "PLACED"
  | "ACCEPTED"
  | "REJECTED"
  | "PREPARING"
  | "PREPARED"
  | "PICKED_UP"
  | "DELIVERED"
  | "CANCELED";
export type PaymentType = "CASH" | "TRANSFER" | "MERCADOPAGO" | "VOUCHER";

export type Waiter = {
  name: string;
};

/** Referencia anidada de stock tal como la devuelven FoodSerializer/DrinkSerializer. */
export type StockRef = {
  id: number;
  name: string;
  initial_quantity: number;
};

export type Item = {
  id: number;
  name: string;
  icon: string;
  price: number;
  remaining: number;
  stock?: StockRef | null;
  units_per_pack?: number;
  /** Borrado lógico: el ítem sigue visible en pedidos viejos, no en la toma. */
  is_active?: boolean;
};

/** Agregado global del pedido (mayonesa, sal, hielo...). No tiene stock. */
export type Extra = {
  id: number;
  name: string;
  price: number;
  icon?: string;
  /** Borrado lógico, igual que `Item.is_active`. */
  is_active?: boolean;
};

/** Payload del formulario compartido (mozo, cliente y pedido manual). */
export type OrderDraft = {
  table: string;
  customer_name: string;
  food: {
    id: number;
    quantity: number;
  }[];
  drinks: {
    id: number;
    quantity: number;
  }[];
  extras: {
    id: number;
    quantity: number;
  }[];
  payment_type: PaymentType;
  comment: string;
};

export type OrderToPlace = {
  waiter?: string;
  customer_id?: string;
  customer_name?: string;
  customer_whatsapp?: string;
  table?: string;
  order_number?: string;
  food?: {
    id: number;
    quantity: number;
  }[];
  drinks?: {
    id: number;
    quantity: number;
  }[];
  extras?: {
    id: number;
    quantity: number;
  }[];
  payment_type: PaymentType;
  comment?: string;
  user_type: UserType;
};

type OrderedFood = {
  food: Item;
  quantity: number;
};

type OrderedDrinks = {
  drink: Item;
  quantity: number;
};

type OrderedExtra = {
  extra: Extra;
  quantity: number;
};

export type Order = {
  id: number;
  /** Número del talonario físico asignado por caja; vacío hasta la aprobación. */
  order_number: string;
  waiter?: Waiter;
  foods: OrderedFood[];
  are_food_ready: boolean;
  drinks: OrderedDrinks[];
  are_drinks_ready: boolean;
  extras: OrderedExtra[];
  table?: string;
  customer_id?: string;
  customer_name?: string;
  customer_whatsapp?: string;
  last_status: {
    status: OrderStatus;
    created_at: string;
  };
  total_price: number;
  payment_type: PaymentType;
  comment: string;
};

export enum UserType {
  Undefined = "undef",
  Waiter = "waiter",
  Cashier = "cashier",
  Chef = "chef",
  Manager = "manager",
  Customer = "customer",
}
export const UserTypeByKey: { [index: string]: UserType } = {
  undef: UserType.Undefined,
  waiter: UserType.Waiter,
  cashier: UserType.Cashier,
  chef: UserType.Chef,
  customer: UserType.Customer,
};

export enum UserRole {
  Chef = "chef",
  Cashier = "cashier",
  Waiter = "waiter",
  Manager = "manager",
}

export type ItemById = { [id: number]: Item };
export type ExtraById = { [id: number]: Extra };
export type QuantityByItem = Map<Item, number>;
export type QuantityByExtra = Map<Extra, number>;
