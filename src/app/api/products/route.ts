import { getDb } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { apiError, readJson } from "@/lib/http";
import {
  createProduct,
  listProducts,
} from "@/modules/catalog/products";
import { createProductSchema } from "@/modules/catalog/schemas";

export async function GET(request: Request) {
  try {
    const category =
      new URL(request.url).searchParams.get("category") ?? "vinos";
    const products = await listProducts(getDb(), { category });
    return Response.json({ products });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const input = createProductSchema.parse(await readJson(request));
    const product = await createProduct(getDb(), input);
    return Response.json({ product }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
