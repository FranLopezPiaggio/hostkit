import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { inventoryMovements, products } from "@/db/schema";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { auditDelta } from "./ledger";
import { getStockLevels } from "./stock";

export type AuditCount = {
  productId: string;
  countedQty: number;
};

export type AuditAdjustment = {
  productId: string;
  derivedStock: number;
  countedQty: number;
  delta: number;
};

export async function applyAudit(
  db: Db,
  counts: AuditCount[],
  createdBy?: string,
): Promise<AuditAdjustment[]> {
  if (counts.length === 0) {
    throw new ValidationError("Ingresá al menos un producto");
  }

  if (new Set(counts.map((count) => count.productId)).size !== counts.length) {
    throw new ValidationError("No repitas el mismo producto en la auditoría");
  }

  const stockLevels = await getStockLevels(db);
  const adjustments: AuditAdjustment[] = [];

  for (const count of counts) {
    if (!Number.isInteger(count.countedQty) || count.countedQty < 0) {
      throw new ValidationError("El conteo físico no puede ser negativo");
    }

    const [product] = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.id, count.productId))
      .limit(1);

    if (!product) throw new NotFoundError("Producto no encontrado");

    const derivedStock = stockLevels.get(count.productId) ?? 0;
    const delta = auditDelta(derivedStock, count.countedQty);

    if (delta === 0) continue;

    await db.insert(inventoryMovements).values({
      productId: count.productId,
      type: "AUDIT_ADJUSTMENT",
      delta,
      createdBy,
      note: `Auditoría física: sistema ${derivedStock}, contado ${count.countedQty}`,
    });

    adjustments.push({
      productId: count.productId,
      derivedStock,
      countedQty: count.countedQty,
      delta,
    });
  }

  return adjustments;
}
