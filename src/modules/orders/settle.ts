import { and, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { inventoryMovements, orderItems, orders } from "@/db/schema";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { getStay } from "@/modules/stays/stays";

export type SettleResult = {
  order: typeof orders.$inferSelect;
  settled: boolean;
};

export async function settleOrder(
  db: Db,
  orderId: number,
  createdBy?: string,
): Promise<SettleResult> {
  const [order] = await db
    .update(orders)
    .set({ status: "PAID", paidAt: new Date() })
    .where(and(eq(orders.id, orderId), eq(orders.status, "PENDING_PAYMENT")))
    .returning();

  if (!order) {
    const [existing] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!existing) throw new NotFoundError("Pedido no encontrado");
    return { order: existing, settled: false };
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

  if (items.length > 0) {
    await db.insert(inventoryMovements).values(
      items.map((item) => ({
        productId: item.productId,
        type: "SALE" as const,
        delta: -item.quantity,
        orderId,
        createdBy,
        note: `Liquidación pedido #${orderId}`,
      })),
    );
  }

  return { order, settled: true };
}

export async function relinkOrder(
  db: Db,
  orderId: number,
  stayId: string,
) {
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!order) throw new NotFoundError("Pedido no encontrado");

  const stay = await getStay(db, stayId);

  if (stay.propertyId !== order.propertyId) {
    throw new ValidationError("La estadía pertenece a otra propiedad");
  }

  const [updated] = await db
    .update(orders)
    .set({ stayId })
    .where(eq(orders.id, orderId))
    .returning();

  return updated;
}
