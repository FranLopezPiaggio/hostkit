import { and, eq, type SQL, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { inventoryMovements, products } from "@/db/schema";
import { NotFoundError, ValidationError } from "@/lib/errors";

const stockExpression = sql<number>`coalesce(sum(${inventoryMovements.delta}), 0)::int`;

function stockLevels(db: Db) {
  return db
    .select({
      productId: inventoryMovements.productId,
      stock: stockExpression.as("stock"),
    })
    .from(inventoryMovements)
    .groupBy(inventoryMovements.productId)
    .as("stock_levels");
}

const productColumns = {
  id: products.id,
  sku: products.sku,
  name: products.name,
  category: products.category,
  description: products.description,
  origin: products.origin,
  priceCents: products.priceCents,
  imageUrl: products.imageUrl,
  active: products.active,
  sortOrder: products.sortOrder,
};

export type ProductListItem = {
  id: string;
  sku: string;
  name: string;
  category: string;
  description: string;
  origin: string;
  priceCents: number;
  imageUrl: string | null;
  active: boolean;
  sortOrder: number;
  stock: number;
};

export async function listProducts(
  db: Db,
  options: { category?: string; includeInactive?: boolean } = {},
): Promise<ProductListItem[]> {
  const conditions: SQL[] = [];
  const levels = stockLevels(db);

  if (options.category) {
    conditions.push(eq(products.category, options.category));
  }

  if (!options.includeInactive) {
    conditions.push(eq(products.active, true));
  }

  return db
    .select({
      ...productColumns,
      stock: sql<number>`coalesce(${levels.stock}, 0)::int`,
    })
    .from(products)
    .leftJoin(levels, eq(levels.productId, products.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(products.sortOrder, products.name);
}

export async function getProduct(
  db: Db,
  id: string,
): Promise<ProductListItem | null> {
  const levels = stockLevels(db);
  const [product] = await db
    .select({
      ...productColumns,
      stock: sql<number>`coalesce(${levels.stock}, 0)::int`,
    })
    .from(products)
    .leftJoin(levels, eq(levels.productId, products.id))
    .where(eq(products.id, id))
    .limit(1);

  return product ?? null;
}

export type NewProductInput = {
  sku: string;
  name: string;
  description: string;
  origin: string;
  category?: string;
  priceCents: number;
  imageUrl?: string | null;
  active?: boolean;
  sortOrder?: number;
};

export async function createProduct(db: Db, input: NewProductInput) {
  const [product] = await db
    .insert(products)
    .values({
      ...input,
      category: input.category ?? "vinos",
    })
    .returning();

  return product;
}

export async function updateProduct(
  db: Db,
  id: string,
  patch: Partial<NewProductInput>,
) {
  if (Object.keys(patch).length === 0) {
    throw new ValidationError("No hay cambios para aplicar");
  }

  const [product] = await db
    .update(products)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(products.id, id))
    .returning();

  if (!product) throw new NotFoundError("Producto no encontrado");

  return product;
}
