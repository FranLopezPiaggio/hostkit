import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db";
import { inventoryMovements, products } from "@/db/schema";
import { createTestDatabase } from "@/test/database";
import { stockFrom } from "./ledger";
import { addRestock } from "./movements";
import { getProductStock } from "./stock";
import { listProducts } from "@/modules/catalog/products";

let client: Awaited<ReturnType<typeof createTestDatabase>>["client"];
let db: Db;
let productId: string;

beforeAll(async () => {
  const database = await createTestDatabase();
  client = database.client;
  db = database.db;

  const [product] = await db
    .insert(products)
    .values({
      sku: "rutini-malbec",
      name: "Rutini Colección Malbec",
      description: "Malbec de Valle de Uco",
      origin: "Valle de Uco",
      priceCents: 2_850_000,
    })
    .returning({ id: products.id });

  productId = product.id;
});

afterAll(async () => {
  await client.close();
});

describe("inventory ledger", () => {
  it("derives stock exclusively from the movement sum", async () => {
    await addRestock(db, { productId, quantity: 10 });
    await db.insert(inventoryMovements).values({
      productId,
      type: "SALE",
      delta: -3,
    });

    await expect(getProductStock(db, productId)).resolves.toBe(7);
    expect(stockFrom([{ delta: 10 }, { delta: -3 }])).toBe(7);
  });

  it("exposes the derived stock through the catalog", async () => {
    const [inactive] = await db
      .insert(products)
      .values({
        sku: "oculto",
        name: "Producto oculto",
        description: "No visible",
        origin: "Mendoza",
        priceCents: 1000,
        active: false,
      })
      .returning({ id: products.id });

    const visible = await listProducts(db);
    expect(visible.map((product) => product.id)).toContain(productId);
    expect(visible.map((product) => product.id)).not.toContain(inactive.id);

    const rutini = visible.find((product) => product.id === productId);
    expect(rutini?.stock).toBe(7);
  });

  it("rejects non-positive restocks", async () => {
    await expect(
      addRestock(db, { productId, quantity: 0 }),
    ).rejects.toThrow(/mayor a cero/);
  });

  it("keeps the ledger append-only", async () => {
    const [movement] = await db
      .select({ id: inventoryMovements.id })
      .from(inventoryMovements)
      .where(eq(inventoryMovements.productId, productId))
      .limit(1);

    await expect(
      client.query(
        `update inventory_movements set delta = 1 where id = $1`,
        [movement.id],
      ),
    ).rejects.toThrow(/append-only/);
  });
});
