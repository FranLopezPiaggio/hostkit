import { eq, inArray } from "drizzle-orm";
import type { Db } from "@/db";
import { orderItems, orders, products, properties } from "@/db/schema";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { getStockLevels } from "@/modules/inventory/stock";
import type {
  OrderNotification,
  OrderNotifier,
} from "@/modules/notifications/types";
import { resolveActiveStay } from "@/modules/stays/stays";
import type { CreateOrderInput } from "./schemas";

export type OrderLine = {
  productId: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
};

export type OrderView = {
  id: number;
  status: "PENDING_PAYMENT" | "PAID";
  totalCents: number;
  stayId: string | null;
  guestNote: string | null;
  createdAt: Date;
  items: OrderLine[];
};

export type CreateOrderResult = {
  order: OrderView;
  created: boolean;
};

export type TransactionRunner = <T>(
  run: (tx: Db) => Promise<T>,
) => Promise<T>;

type PricedLine = OrderLine & { lineTotalCents: number };

type TransactionResult = {
  order: OrderView;
  created: boolean;
  propertyName: string;
};

function toView(
  order: typeof orders.$inferSelect,
  lines: OrderLine[],
): OrderView {
  return {
    id: order.id,
    status: order.status,
    totalCents: order.totalCents,
    stayId: order.stayId,
    guestNote: order.guestNote,
    createdAt: order.createdAt,
    items: lines,
  };
}

async function findOrderByKey(
  tx: Db,
  idempotencyKey: string,
): Promise<OrderView | null> {
  const [order] = await tx
    .select()
    .from(orders)
    .where(eq(orders.idempotencyKey, idempotencyKey))
    .limit(1);

  if (!order) return null;

  const items = await tx
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  return toView(
    order,
    items.map((item) => ({
      productId: item.productId,
      name: item.productNameSnapshot,
      unitPriceCents: item.unitPriceSnapshot,
      quantity: item.quantity,
    })),
  );
}

async function createOrderTx(
  tx: Db,
  input: CreateOrderInput,
): Promise<TransactionResult> {
  const [property] = await tx
    .select()
    .from(properties)
    .where(eq(properties.slug, input.propertySlug))
    .limit(1);

  if (!property) throw new NotFoundError("Propiedad no encontrada");

  const existing = await findOrderByKey(tx, input.idempotencyKey);
  if (existing) {
    return { order: existing, created: false, propertyName: property.name };
  }

  const stay = await resolveActiveStay(tx, property.id, property.timezone);

  const productIds = input.items.map((item) => item.productId);
  const rows = await tx
    .select()
    .from(products)
    .where(inArray(products.id, productIds));

  const productById = new Map(rows.map((product) => [product.id, product]));
  const stockLevels = await getStockLevels(tx);

  const lines: PricedLine[] = input.items.map((item) => {
    const product = productById.get(item.productId);

    if (!product || !product.active) {
      throw new NotFoundError("Producto no disponible");
    }

    const available = stockLevels.get(product.id) ?? 0;
    if (item.quantity > available) {
      throw new ConflictError(`Sin stock suficiente de ${product.name}`);
    }

    return {
      productId: product.id,
      name: product.name,
      unitPriceCents: product.priceCents,
      quantity: item.quantity,
      lineTotalCents: product.priceCents * item.quantity,
    };
  });

  const totalCents = lines.reduce(
    (total, line) => total + line.lineTotalCents,
    0,
  );

  const [order] = await tx
    .insert(orders)
    .values({
      propertyId: property.id,
      stayId: stay?.id ?? null,
      idempotencyKey: input.idempotencyKey,
      status: "PENDING_PAYMENT",
      totalCents,
      guestNote: input.guestNote,
    })
    .returning();

  await tx.insert(orderItems).values(
    lines.map((line) => ({
      orderId: order.id,
      productId: line.productId,
      productNameSnapshot: line.name,
      unitPriceSnapshot: line.unitPriceCents,
      quantity: line.quantity,
    })),
  );

  return {
    order: toView(
      order,
      lines.map((line) => ({
        productId: line.productId,
        name: line.name,
        unitPriceCents: line.unitPriceCents,
        quantity: line.quantity,
      })),
    ),
    created: true,
    propertyName: property.name,
  };
}

function errorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;

  const candidate = error as {
    code?: unknown;
    cause?: { code?: unknown };
  };

  if (typeof candidate.code === "string") return candidate.code;
  if (typeof candidate.cause?.code === "string") return candidate.cause.code;

  return undefined;
}

function buildNotification(
  order: OrderView,
  propertyName: string,
): OrderNotification {
  return {
    orderId: order.id,
    propertyName,
    totalCents: order.totalCents,
    stayId: order.stayId,
    items: order.items.map((item) => ({
      name: item.name,
      quantity: item.quantity,
    })),
  };
}

export async function createOrder(
  run: TransactionRunner,
  input: CreateOrderInput,
  notifier?: OrderNotifier,
): Promise<CreateOrderResult> {
  let result: TransactionResult;

  try {
    result = await run((tx) => createOrderTx(tx, input));
  } catch (error) {
    if (errorCode(error) !== "23505") throw error;

    const existing = await run((tx) =>
      findOrderByKey(tx, input.idempotencyKey),
    );

    if (!existing) throw error;
    return { order: existing, created: false };
  }

  if (result.created && notifier) {
    try {
      await notifier.orderCreated(
        buildNotification(result.order, result.propertyName),
      );
    } catch (error) {
      console.error("No se pudo notificar el pedido", error);
    }
  }

  return { order: result.order, created: result.created };
}
