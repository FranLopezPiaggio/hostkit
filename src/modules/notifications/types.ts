export type OrderNotification = {
  orderId: number;
  propertyName: string;
  totalCents: number;
  stayId: string | null;
  items: { name: string; quantity: number }[];
};

export interface OrderNotifier {
  orderCreated(payload: OrderNotification): Promise<void> | void;
}
