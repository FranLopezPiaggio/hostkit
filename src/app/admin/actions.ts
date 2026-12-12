"use server";

import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb, withTransaction } from "@/db";
import { products, users } from "@/db/schema";
import { AppError } from "@/lib/errors";
import {
  clearSessionCookie,
  createSessionToken,
  getSession,
  setSessionCookie,
} from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { createProduct, updateProduct } from "@/modules/catalog/products";
import { applyAudit } from "@/modules/inventory/audit";
import { addRestock } from "@/modules/inventory/movements";
import { relinkOrder, settleOrder } from "@/modules/orders/settle";

export type ActionState = {
  error?: string;
  message?: string;
  adjustments?: { name: string; delta: number }[];
} | null;

async function assertAdmin() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = text(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Completá email y contraseña" };
  }

  const [user] = await getDb()
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Credenciales inválidas" };
  }

  await setSessionCookie(
    await createSessionToken({ userId: user.id, email: user.email }),
  );

  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/admin/login");
}

export async function settleOrderAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await assertAdmin();
  const orderId = Number(text(formData, "orderId"));

  if (!Number.isInteger(orderId) || orderId <= 0) {
    return { error: "Pedido inválido" };
  }

  try {
    const result = await withTransaction((tx) =>
      settleOrder(tx, orderId, session.userId),
    );

    revalidatePath("/admin/pedidos");
    revalidatePath("/admin");

    return result.settled
      ? { message: `Pedido #${orderId} marcado como pagado` }
      : { message: `El pedido #${orderId} ya estaba pagado` };
  } catch (error) {
    if (error instanceof AppError) return { error: error.message };
    console.error(error);
    return { error: "No se pudo liquidar el pedido" };
  }
}

export async function relinkOrderAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertAdmin();
  const orderId = Number(text(formData, "orderId"));
  const stayId = text(formData, "stayId");

  if (!Number.isInteger(orderId) || orderId <= 0 || !stayId) {
    return { error: "Elegí una estadía para vincular" };
  }

  try {
    const order = await withTransaction((tx) =>
      relinkOrder(tx, orderId, stayId),
    );

    revalidatePath("/admin/pedidos");
    revalidatePath("/admin");

    return { message: `Pedido #${order.id} vinculado a la estadía` };
  } catch (error) {
    if (error instanceof AppError) return { error: error.message };
    console.error(error);
    return { error: "No se pudo vincular el pedido" };
  }
}

export async function createProductAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertAdmin();

  const priceArs = Number(text(formData, "priceArs"));
  if (!Number.isFinite(priceArs) || priceArs <= 0) {
    return { error: "Ingresá un precio válido" };
  }

  try {
    await createProduct(getDb(), {
      sku: text(formData, "sku"),
      name: text(formData, "name"),
      origin: text(formData, "origin"),
      description: text(formData, "description"),
      category: text(formData, "category") || "vinos",
      priceCents: Math.round(priceArs * 100),
    });

    revalidatePath("/admin/carta");
    revalidatePath("/admin/auditoria");

    return { message: "Producto creado" };
  } catch (error) {
    if (error instanceof AppError) return { error: error.message };
    console.error(error);
    return { error: "No se pudo crear el producto" };
  }
}

export async function restockAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await assertAdmin();
  const productId = text(formData, "productId");
  const quantity = Number(text(formData, "quantity"));

  if (!productId || !Number.isInteger(quantity) || quantity <= 0) {
    return { error: "Ingresá una cantidad válida" };
  }

  try {
    await addRestock(getDb(), {
      productId,
      quantity,
      note: text(formData, "note") || undefined,
      createdBy: session.userId,
    });

    revalidatePath("/admin/carta");
    revalidatePath("/admin/auditoria");

    return { message: "Reposición registrada" };
  } catch (error) {
    if (error instanceof AppError) return { error: error.message };
    console.error(error);
    return { error: "No se pudo registrar la reposición" };
  }
}

export async function toggleProductAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertAdmin();
  const productId = text(formData, "productId");
  const active = text(formData, "active") === "true";

  if (!productId) return { error: "Producto inválido" };

  try {
    await updateProduct(getDb(), productId, { active });
    revalidatePath("/admin/carta");

    return { message: active ? "Producto activado" : "Producto pausado" };
  } catch (error) {
    if (error instanceof AppError) return { error: error.message };
    console.error(error);
    return { error: "No se pudo actualizar el producto" };
  }
}

export async function auditAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await assertAdmin();

  const counts: { productId: string; countedQty: number }[] = [];
  const prefix = "count:";

  for (const [key, value] of formData.entries()) {
    if (!key.startsWith(prefix) || typeof value !== "string") continue;

    const raw = value.trim();
    if (raw === "") continue;

    counts.push({
      productId: key.slice(prefix.length),
      countedQty: Number(raw),
    });
  }

  if (counts.length === 0) {
    return { error: "Ingresá al menos un conteo" };
  }

  try {
    const adjustments = await withTransaction((tx) =>
      applyAudit(tx, counts, session.userId),
    );

    revalidatePath("/admin/auditoria");
    revalidatePath("/admin/carta");

    if (adjustments.length === 0) {
      return { message: "Sin diferencias, no se registraron ajustes" };
    }

    const rows = await getDb()
      .select({ id: products.id, name: products.name })
      .from(products)
      .where(
        inArray(
          products.id,
          adjustments.map((adjustment) => adjustment.productId),
        ),
      );

    const nameById = new Map(rows.map((row) => [row.id, row.name]));

    return {
      message: `Auditoría guardada: ${adjustments.length} ajuste(s)`,
      adjustments: adjustments.map((adjustment) => ({
        name: nameById.get(adjustment.productId) ?? adjustment.productId,
        delta: adjustment.delta,
      })),
    };
  } catch (error) {
    if (error instanceof AppError) return { error: error.message };
    console.error(error);
    return { error: "No se pudo guardar la auditoría" };
  }
}
