import { eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { inventoryMovements } from "@/db/schema";

const stockExpression = sql<number>`coalesce(sum(${inventoryMovements.delta}), 0)::int`;

export async function getProductStock(
  db: Db,
  productId: string,
): Promise<number> {
  const [row] = await db
    .select({ stock: stockExpression })
    .from(inventoryMovements)
    .where(eq(inventoryMovements.productId, productId));

  return row?.stock ?? 0;
}

export async function getStockLevels(db: Db): Promise<Map<string, number>> {
  const rows = await db
    .select({
      productId: inventoryMovements.productId,
      stock: stockExpression,
    })
    .from(inventoryMovements)
    .groupBy(inventoryMovements.productId);

  return new Map(rows.map((row) => [row.productId, row.stock]));
}
