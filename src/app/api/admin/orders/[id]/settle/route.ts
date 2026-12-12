import { withTransaction } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { apiError, parseId } from "@/lib/http";
import { settleOrder } from "@/modules/orders/settle";

export async function POST(
  _request: Request,
  context: RouteContext<"/api/admin/orders/[id]/settle">,
) {
  try {
    const session = await requireAdmin();
    const { id } = await context.params;
    const result = await withTransaction((tx) =>
      settleOrder(tx, parseId(id), session.userId),
    );

    return Response.json(result);
  } catch (error) {
    return apiError(error);
  }
}
