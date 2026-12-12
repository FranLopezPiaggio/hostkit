import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db";
import { inventoryMovements, products, properties } from "@/db/schema";
import { applyAudit } from "@/modules/inventory/audit";
import { addRestock } from "@/modules/inventory/movements";
import { getProductStock } from "@/modules/inventory/stock";
import { createOrder, type TransactionRunner } from "@/modules/orders/create";
import { relinkOrder, settleOrder } from "@/modules/orders/settle";
import { createStay, todayInTimeZone } from "@/modules/stays/stays";
import { createTestDatabase } from "@/test/database";

const TIMEZONE = "America/Argentina/Buenos_Aires";

function shiftDate(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

let client: Awaited<ReturnType<typeof createTestDatabase>>["client"];
let db: Db;
let run: TransactionRunner;
let settledProductId: string;
let auditProductId: string;
let settledStayId: string;

beforeAll(async () => {
  const database = await createTestDatabase();
  client = database.client;
  db = database.db;
  run = (callback) => db.transaction((tx) => callback(tx));

  for (const [slug, name] of [
    ["casa-settlement", "Casa Settlement"],
    ["casa-sin-stay", "Casa sin stay"],
  ]) {
    await db.insert(properties).values({
      slug,
      name,
      address: "Los Aromos 120",
      description: "Casa de campo",
      wifiSsid: "ssid",
      wifiPassword: "pass",
      checkinTime: "15:00",
      checkoutTime: "11:00",
      timezone: TIMEZONE,
    });
  }

  const today = todayInTimeZone(TIMEZONE);
  const [withStay] = await db
    .select({ id: properties.id })
    .from(properties)
    .where(eq(properties.slug, "casa-settlement"));

  const stay = await createStay(db, {
    propertyId: withStay.id,
    guestName: "Familia Pérez",
    checkinDate: shiftDate(today, -1),
    checkoutDate: shiftDate(today, 1),
  });
  settledStayId = stay.id;

  const [settledProduct] = await db
    .insert(products)
    .values({
      sku: "settled",
      name: "Vino a liquidar",
      description: "Tinto",
      origin: "Valle de Uco",
      priceCents: 1_000_000,
    })
    .returning({ id: products.id });
  settledProductId = settledProduct.id;
  await addRestock(db, { productId: settledProductId, quantity: 6 });

  const [auditProduct] = await db
    .insert(products)
    .values({
      sku: "audit",
      name: "Vino a auditar",
      description: "Blanco",
      origin: "Luján de Cuyo",
      priceCents: 800_000,
    })
    .returning({ id: products.id });
  auditProductId = auditProduct.id;
  await addRestock(db, { productId: auditProductId, quantity: 10 });
});

afterAll(async () => {
  await client.close();
});

describe("settleOrder", () => {
  it("marks the order paid once and writes a single SALE movement", async () => {
    const created = await createOrder(run, {
      propertySlug: "casa-settlement",
      idempotencyKey: crypto.randomUUID(),
      items: [{ productId: settledProductId, quantity: 2 }],
    });

    const first = await run((tx) => settleOrder(tx, created.order.id));
    const second = await run((tx) => settleOrder(tx, created.order.id));

    expect(first.settled).toBe(true);
    expect(second.settled).toBe(false);
    expect(second.order.status).toBe("PAID");

    const sales = await db
      .select()
      .from(inventoryMovements)
      .where(
        and(
          eq(inventoryMovements.orderId, created.order.id),
          eq(inventoryMovements.type, "SALE"),
        ),
      );

    expect(sales).toHaveLength(1);
    expect(sales[0].delta).toBe(-2);
    await expect(getProductStock(db, settledProductId)).resolves.toBe(4);
  });

  it("rejects an unknown order", async () => {
    await expect(run((tx) => settleOrder(tx, 999_999))).rejects.toThrow(
      /Pedido no encontrado/,
    );
  });
});

describe("relinkOrder", () => {
  it("links an orphan order to a stay of the same property", async () => {
    const created = await createOrder(run, {
      propertySlug: "casa-sin-stay",
      idempotencyKey: crypto.randomUUID(),
      items: [{ productId: settledProductId, quantity: 1 }],
    });

    expect(created.order.stayId).toBeNull();

    const [property] = await db
      .select({ id: properties.id })
      .from(properties)
      .where(eq(properties.slug, "casa-sin-stay"));

    const today = todayInTimeZone(TIMEZONE);
    const stay = await createStay(db, {
      propertyId: property.id,
      guestName: "Huésped tardío",
      checkinDate: shiftDate(today, -1),
      checkoutDate: shiftDate(today, 2),
    });

    const relinked = await run((tx) =>
      relinkOrder(tx, created.order.id, stay.id),
    );

    expect(relinked.stayId).toBe(stay.id);
  });

  it("rejects a stay from another property", async () => {
    const created = await createOrder(run, {
      propertySlug: "casa-sin-stay",
      idempotencyKey: crypto.randomUUID(),
      items: [{ productId: settledProductId, quantity: 1 }],
    });

    await expect(
      run((tx) => relinkOrder(tx, created.order.id, settledStayId)),
    ).rejects.toThrow(/otra propiedad/);
  });
});

describe("applyAudit", () => {
  it("registers a compensating movement without touching history", async () => {
    const adjustments = await run((tx) =>
      applyAudit(tx, [{ productId: auditProductId, countedQty: 7 }]),
    );

    expect(adjustments).toEqual([
      {
        productId: auditProductId,
        derivedStock: 10,
        countedQty: 7,
        delta: -3,
      },
    ]);

    await expect(getProductStock(db, auditProductId)).resolves.toBe(7);

    const movements = await db
      .select()
      .from(inventoryMovements)
      .where(eq(inventoryMovements.productId, auditProductId));

    expect(movements).toHaveLength(2);
    expect(movements.filter((movement) => movement.type === "RESTOCK")).toHaveLength(1);
    expect(
      movements.filter((movement) => movement.type === "AUDIT_ADJUSTMENT"),
    ).toHaveLength(1);
  });

  it("does not write a movement when the count matches", async () => {
    const adjustments = await run((tx) =>
      applyAudit(tx, [{ productId: auditProductId, countedQty: 7 }]),
    );

    expect(adjustments).toEqual([]);
  });

  it("rejects duplicated products and negative counts", async () => {
    await expect(
      run((tx) =>
        applyAudit(tx, [
          { productId: auditProductId, countedQty: 1 },
          { productId: auditProductId, countedQty: 2 },
        ]),
      ),
    ).rejects.toThrow(/No repitas/);

    await expect(
      run((tx) =>
        applyAudit(tx, [{ productId: auditProductId, countedQty: -1 }]),
      ),
    ).rejects.toThrow(/negativo/);
  });
});
