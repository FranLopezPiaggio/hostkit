import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db";
import { orders, products, properties, stays } from "@/db/schema";
import { createTestDatabase } from "@/test/database";
import { addRestock } from "@/modules/inventory/movements";
import { todayInTimeZone } from "@/modules/stays/stays";
import {
  createOrder,
  type TransactionRunner,
} from "./create";
import type { CreateOrderInput } from "./schemas";

const TIMEZONE = "America/Argentina/Buenos_Aires";

function shiftDate(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

let client: Awaited<ReturnType<typeof createTestDatabase>>["client"];
let db: Db;
let run: TransactionRunner;
let propertyId: string;
let stillWineId: string;
let emptyWineId: string;

let notifications = 0;
const notifier = {
  orderCreated() {
    notifications += 1;
  },
};

beforeAll(async () => {
  const database = await createTestDatabase();
  client = database.client;
  db = database.db;
  run = (callback) => db.transaction((tx) => callback(tx));

  const [property] = await db
    .insert(properties)
    .values({
      slug: "casa-los-aromos",
      name: "Casa Los Aromos",
      address: "Los Aromos 120",
      description: "Casa de campo",
      wifiSsid: "ssid",
      wifiPassword: "pass",
      checkinTime: "15:00",
      checkoutTime: "11:00",
      timezone: TIMEZONE,
    })
    .returning({ id: properties.id });
  propertyId = property.id;

  await db
    .insert(properties)
    .values({
      slug: "casa-sin-huespedes",
      name: "Casa sin huéspedes",
      address: "Otra 1",
      description: "Sin estadías",
      wifiSsid: "ssid",
      wifiPassword: "pass",
      checkinTime: "15:00",
      checkoutTime: "11:00",
      timezone: TIMEZONE,
    })
    .returning({ id: properties.id });

  const today = todayInTimeZone(TIMEZONE);
  await db.insert(stays).values({
    propertyId,
    guestName: "Familia Pérez",
    checkinDate: shiftDate(today, -1),
    checkoutDate: shiftDate(today, 1),
  });

  const [stillWine] = await db
    .insert(products)
    .values({
      sku: "rutini",
      name: "Rutini Colección Malbec",
      description: "Malbec",
      origin: "Valle de Uco",
      priceCents: 2_850_000,
    })
    .returning({ id: products.id });
  stillWineId = stillWine.id;
  await addRestock(db, { productId: stillWineId, quantity: 6 });

  const [emptyWine] = await db
    .insert(products)
    .values({
      sku: "agotado",
      name: "Vino agotado",
      description: "Sin stock",
      origin: "Mendoza",
      priceCents: 1_000,
    })
    .returning({ id: products.id });
  emptyWineId = emptyWine.id;
});

afterAll(async () => {
  await client.close();
});

function input(overrides: Partial<CreateOrderInput> = {}): CreateOrderInput {
  return {
    propertySlug: "casa-los-aromos",
    idempotencyKey: crypto.randomUUID(),
    items: [{ productId: stillWineId, quantity: 2 }],
    ...overrides,
  };
}

describe("createOrder", () => {
  it("creates the order with frozen snapshots and notifies once", async () => {
    notifications = 0;
    const result = await createOrder(run, input(), notifier);

    expect(result.created).toBe(true);
    expect(result.order.status).toBe("PENDING_PAYMENT");
    expect(result.order.totalCents).toBe(5_700_000);
    expect(result.order.stayId).not.toBeNull();
    expect(result.order.items).toEqual([
      {
        productId: stillWineId,
        name: "Rutini Colección Malbec",
        unitPriceCents: 2_850_000,
        quantity: 2,
      },
    ]);
    expect(notifications).toBe(1);
  });

  it("returns the same order for a repeated idempotency key without notifying again", async () => {
    notifications = 0;
    const payload = input();

    const first = await createOrder(run, payload, notifier);
    const second = await createOrder(run, payload, notifier);

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(second.order.id).toBe(first.order.id);
    expect(notifications).toBe(1);

    const [stored] = await db
      .select({ total: orders.totalCents })
      .from(orders)
      .where(eq(orders.id, first.order.id));
    expect(stored.total).toBe(first.order.totalCents);
  });

  it("keeps item snapshots even after the product price changes", async () => {
    const first = await createOrder(run, input(), notifier);

    await db
      .update(products)
      .set({ priceCents: 9_999_999 })
      .where(eq(products.id, stillWineId));

    const repeated = await createOrder(
      run,
      input({ items: [{ productId: stillWineId, quantity: 1 }] }),
      notifier,
    );

    expect(repeated.order.items[0].unitPriceCents).toBe(9_999_999);

    const [original] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, first.order.id));

    expect(original.totalCents).toBe(5_700_000);

    await db
      .update(products)
      .set({ priceCents: 2_850_000 })
      .where(eq(products.id, stillWineId));
  });

  it("falls back to stay_id = null when no stay covers today", async () => {
    const result = await createOrder(
      run,
      input({ propertySlug: "casa-sin-huespedes" }),
      notifier,
    );

    expect(result.created).toBe(true);
    expect(result.order.stayId).toBeNull();
  });

  it("rejects products without available stock", async () => {
    await expect(
      createOrder(
        run,
        input({ items: [{ productId: emptyWineId, quantity: 1 }] }),
        notifier,
      ),
    ).rejects.toThrow(/Sin stock suficiente/);
  });
});
