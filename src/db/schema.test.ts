import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "./schema";
import { seedData } from "./seed";

const MIGRATIONS_DIR = join(process.cwd(), "src/db/migrations");

function migrationSql(): string {
  return readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort()
    .map((file) => readFileSync(join(MIGRATIONS_DIR, file), "utf8"))
    .join("\n--> statement-breakpoint\n");
}

let db: PGlite;

async function createProperty(slug: string): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    `insert into properties
      (slug, name, address, description, wifi_ssid, wifi_password, checkin_time, checkout_time)
     values ($1, 'Casa Los Aromos', 'Los Aromos 120', 'Casa de campo', 'ssid', 'pass', '15:00', '11:00')
     returning id`,
    [slug],
  );

  return rows[0].id;
}

async function createProduct(sku: string): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    `insert into products (sku, name, description, origin, price_cents)
     values ($1, 'Rutini', 'Malbec', 'Valle de Uco', 2850000)
     returning id`,
    [sku],
  );

  return rows[0].id;
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(migrationSql());
});

afterAll(async () => {
  await db.close();
});

describe("initial migration", () => {
  it("creates every table of the schema", async () => {
    const { rows } = await db.query<{ table_name: string }>(
      `select table_name from information_schema.tables where table_schema = 'public'`,
    );

    const tables = rows.map((row) => row.table_name);

    expect(tables).toEqual(
      expect.arrayContaining([
        "users",
        "properties",
        "property_amenities",
        "stays",
        "products",
        "orders",
        "order_items",
        "inventory_movements",
      ]),
    );
  });

  it("enforces a unique idempotency_key on orders", async () => {
    const propertyId = await createProperty("casa-idempotencia");
    const key = crypto.randomUUID();

    const insert = (total: number) =>
      db.query(
        `insert into orders (property_id, idempotency_key, total_cents)
         values ($1, $2, $3)`,
        [propertyId, key, total],
      );

    await insert(1000);
    await expect(insert(2000)).rejects.toThrow(/duplicate key|unique/i);
  });

  it("keeps inventory_movements append-only", async () => {
    const productId = await createProduct("sku-append-only");
    const { rows } = await db.query<{ id: number }>(
      `insert into inventory_movements (product_id, type, delta)
       values ($1, 'RESTOCK', 10)
       returning id`,
      [productId],
    );

    await expect(
      db.query(`update inventory_movements set delta = 99 where id = $1`, [
        rows[0].id,
      ]),
    ).rejects.toThrow(/append-only/i);

    await expect(
      db.query(`delete from inventory_movements where id = $1`, [rows[0].id]),
    ).rejects.toThrow(/append-only/i);
  });

  it("rejects invalid stays, order items and movements", async () => {
    const propertyId = await createProperty("casa-constraints");
    const productId = await createProduct("sku-constraints");

    await expect(
      db.query(
        `insert into stays (property_id, guest_name, checkin_date, checkout_date)
         values ($1, 'Huésped', '2026-12-10', '2026-12-10')`,
        [propertyId],
      ),
    ).rejects.toThrow(/check constraint/i);

    await expect(
      db.query(
        `insert into inventory_movements (product_id, type, delta)
         values ($1, 'AUDIT_ADJUSTMENT', 0)`,
        [productId],
      ),
    ).rejects.toThrow(/check constraint/i);

    const { rows } = await db.query<{ id: number }>(
      `insert into orders (property_id, idempotency_key, total_cents)
       values ($1, $2, 1000)
       returning id`,
      [propertyId, crypto.randomUUID()],
    );

    await expect(
      db.query(
        `insert into order_items
          (order_id, product_id, product_name_snapshot, unit_price_snapshot, quantity)
         values ($1, $2, 'Rutini', 2850000, 0)`,
        [rows[0].id, productId],
      ),
    ).rejects.toThrow(/check constraint/i);
  });

  it("rejects orders pointing to an unknown property", async () => {
    await expect(
      db.query(
        `insert into orders (property_id, idempotency_key, total_cents)
         values ($1, $2, 1000)`,
        [crypto.randomUUID(), crypto.randomUUID()],
      ),
    ).rejects.toThrow(/foreign key/i);
  });
});

describe("demo seed", () => {
  it("loads the property, wines and sample orders once", async () => {
    const client = new PGlite();
    await client.exec(migrationSql());
    const seeded = drizzle(client, { schema });

    await seedData(seeded);
    await seedData(seeded);

    const count = async (table: string): Promise<number> => {
      const { rows } = await client.query<{ total: number }>(
        `select count(*)::int as total from ${table}`,
      );
      return rows[0].total;
    };

    await expect(count("properties")).resolves.toBe(1);
    await expect(count("property_amenities")).resolves.toBe(5);
    await expect(count("users")).resolves.toBe(1);
    await expect(count("products")).resolves.toBe(5);
    await expect(count("orders")).resolves.toBe(3);
    await expect(count("order_items")).resolves.toBe(3);
    await expect(count("stays")).resolves.toBe(1);
    await expect(count("inventory_movements")).resolves.toBe(5);

    const { rows } = await client.query<{ stock: number }>(
      `select coalesce(sum(delta), 0)::int as stock
       from inventory_movements
       where product_id = (select id from products where sku = 'rutini-malbec')`,
    );

    expect(rows[0].stock).toBe(5);

    await client.close();
  });
});
