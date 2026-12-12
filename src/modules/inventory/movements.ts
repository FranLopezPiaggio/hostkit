import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { inventoryMovements, products } from "@/db/schema";
import { NotFoundError, ValidationError } from "@/lib/errors";

export type RestockInput = {
  productId: string;
  quantity: number;
  note?: string;
  createdBy?: string;
};

export async function addRestock(db: Db, input: RestockInput) {
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    throw new ValidationError("La reposición debe ser mayor a cero");
  }

  const [product] = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.id, input.productId))
    .limit(1);

  if (!product) throw new NotFoundError("Producto no encontrado");

  const [movement] = await db
    .insert(inventoryMovements)
    .values({
      productId: input.productId,
      type: "RESTOCK",
      delta: input.quantity,
      note: input.note,
      createdBy: input.createdBy,
    })
    .returning();

  return movement;
}
