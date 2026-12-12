import type { OrderNotifier } from "./types";

export const logNotifier: OrderNotifier = {
  orderCreated(payload) {
    console.info(
      `[order] #${payload.orderId} · ${payload.propertyName} · ${payload.items
        .map((item) => `${item.quantity}x ${item.name}`)
        .join(", ")} · ${payload.totalCents} cents · stay ${
        payload.stayId ?? "sin asignar"
      }`,
    );
  },
};
