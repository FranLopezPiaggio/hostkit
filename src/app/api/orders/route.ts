import { withTransaction } from "@/db";
import { apiError, readJson } from "@/lib/http";
import { createOrder } from "@/modules/orders/create";
import { createOrderSchema } from "@/modules/orders/schemas";
import { logNotifier } from "@/modules/notifications/log";

export async function POST(request: Request) {
  try {
    const input = createOrderSchema.parse(await readJson(request));
    const result = await createOrder(withTransaction, input, logNotifier);

    return Response.json(result, { status: result.created ? 201 : 200 });
  } catch (error) {
    return apiError(error);
  }
}
