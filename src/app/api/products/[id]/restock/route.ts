import { getDb } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { apiError, readJson } from "@/lib/http";
import { restockSchema } from "@/modules/catalog/schemas";
import { addRestock } from "@/modules/inventory/movements";
import { getProductStock } from "@/modules/inventory/stock";

export async function POST(
  request: Request,
  context: RouteContext<"/api/products/[id]/restock">,
) {
  try {
    const session = await requireAdmin();
    const { id } = await context.params;
    const input = restockSchema.parse(await readJson(request));

    const movement = await addRestock(getDb(), {
      productId: id,
      quantity: input.quantity,
      note: input.note,
      createdBy: session.userId,
    });

    const stock = await getProductStock(getDb(), id);
    return Response.json({ movement, stock }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
