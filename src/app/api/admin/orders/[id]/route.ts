import { withTransaction } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { apiError, parseId, readJson } from "@/lib/http";
import { relinkOrder } from "@/modules/orders/settle";
import { relinkOrderSchema } from "@/modules/orders/schemas";

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/admin/orders/[id]">,
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const input = relinkOrderSchema.parse(await readJson(request));
    const order = await withTransaction((tx) =>
      relinkOrder(tx, parseId(id), input.stayId),
    );

    return Response.json({ order });
  } catch (error) {
    return apiError(error);
  }
}
