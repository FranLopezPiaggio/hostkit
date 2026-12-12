import { getDb } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { apiError, readJson } from "@/lib/http";
import { updateProduct } from "@/modules/catalog/products";
import { updateProductSchema } from "@/modules/catalog/schemas";

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/products/[id]">,
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const patch = updateProductSchema.parse(await readJson(request));
    const product = await updateProduct(getDb(), id, patch);
    return Response.json({ product });
  } catch (error) {
    return apiError(error);
  }
}
