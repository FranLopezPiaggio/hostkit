import { eq } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import type { Db } from "./index";
import * as schema from "./schema";
import { laLupita } from "@/data/properties/lalupita";

function isoDate(offsetDays: number, timeZone: string): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(date);
}

async function insertSampleOrders(
  tx: Db,
  propertyId: string,
  stayId: string,
  adminId: string,
  productIds: Record<string, string>,
): Promise<void> {
  const wines = laLupita.wines.slice(0, 3);

  const [activeOrder] = await tx
    .insert(schema.orders)
    .values({
      propertyId,
      stayId,
      idempotencyKey: crypto.randomUUID(),
      status: "PENDING_PAYMENT",
      totalCents: wines[2].priceCents * 2,
    })
    .returning({ id: schema.orders.id });

  await tx.insert(schema.orderItems).values({
    orderId: activeOrder.id,
    productId: productIds[wines[2].sku],
    productNameSnapshot: wines[2].name,
    unitPriceSnapshot: wines[2].priceCents,
    quantity: 2,
  });

  const [paidOrder] = await tx
    .insert(schema.orders)
    .values({
      propertyId,
      stayId,
      idempotencyKey: crypto.randomUUID(),
      status: "PAID",
      totalCents: wines[0].priceCents,
      paidAt: new Date(),
    })
    .returning({ id: schema.orders.id });

  await tx.insert(schema.orderItems).values({
    orderId: paidOrder.id,
    productId: productIds[wines[0].sku],
    productNameSnapshot: wines[0].name,
    unitPriceSnapshot: wines[0].priceCents,
    quantity: 1,
  });

  await tx.insert(schema.inventoryMovements).values({
    productId: productIds[wines[0].sku],
    type: "SALE",
    delta: -1,
    orderId: paidOrder.id,
    createdBy: adminId,
    note: `Liquidación pedido #${paidOrder.id}`,
  });

  const [orphanOrder] = await tx
    .insert(schema.orders)
    .values({
      propertyId,
      stayId: null,
      idempotencyKey: crypto.randomUUID(),
      status: "PENDING_PAYMENT",
      totalCents: wines[1].priceCents,
    })
    .returning({ id: schema.orders.id });

  await tx.insert(schema.orderItems).values({
    orderId: orphanOrder.id,
    productId: productIds[wines[1].sku],
    productNameSnapshot: wines[1].name,
    unitPriceSnapshot: wines[1].priceCents,
    quantity: 1,
  });
}

export async function seedData(tx: Db): Promise<void> {
  const [existing] = await tx
    .select({ id: schema.properties.id })
    .from(schema.properties)
    .where(eq(schema.properties.slug, laLupita.slug))
    .limit(1);

  if (existing) return;

  const email = process.env.ADMIN_EMAIL ?? laLupita.admin.email;
  const password = process.env.ADMIN_PASSWORD ?? "hostkit-demo";

  const [admin] = await tx
    .insert(schema.users)
    .values({
      email,
      name: laLupita.admin.name,
      role: "admin",
      emailVerified: true,
    })
    .onConflictDoNothing({ target: schema.users.email })
    .returning({ id: schema.users.id });

  const adminId =
    admin?.id ??
    (
      await tx
        .select({ id: schema.users.id })
        .from(schema.users)
        .where(eq(schema.users.email, email))
        .limit(1)
    )[0].id;

  await tx
    .insert(schema.account)
    .values({
      userId: adminId,
      providerId: "credential",
      accountId: adminId,
      password: await hashPassword(password),
    })
    .onConflictDoNothing();

  const [property] = await tx
    .insert(schema.properties)
    .values({
      slug: laLupita.slug,
      name: laLupita.name,
      address: laLupita.address,
      addressUrl: laLupita.addressUrl,
      timezone: laLupita.timezone,
      description: laLupita.description,
      wifiSsid: laLupita.wifiSsid,
      wifiPassword: laLupita.wifiPassword,
      checkinTime: laLupita.checkinTime,
      checkoutTime: laLupita.checkoutTime,
      videoUrl: laLupita.heroVideo,
      images: [laLupita.heroPoster, ...laLupita.images],
      rules: laLupita.rules,
    })
    .returning({ id: schema.properties.id });

  await tx.insert(schema.propertyAmenities).values(
    laLupita.amenities.map((amenity, index) => ({
      propertyId: property.id,
      ...amenity,
      sortOrder: index,
    })),
  );

  const insertedProducts = await tx
    .insert(schema.products)
    .values(
      laLupita.wines.map((wine, index) => ({
        sku: wine.sku,
        name: wine.name,
        category: "vinos",
        description: wine.description,
        origin: wine.origin,
        priceCents: wine.priceCents,
        sortOrder: index,
      })),
    )
    .returning({ id: schema.products.id, sku: schema.products.sku });

  const productIds = Object.fromEntries(
    insertedProducts.map((product) => [product.sku, product.id]),
  );

  await tx.insert(schema.inventoryMovements).values(
    laLupita.wines
      .filter((wine) => wine.stock > 0)
      .map((wine) => ({
        productId: productIds[wine.sku],
        type: "RESTOCK" as const,
        delta: wine.stock,
        createdBy: adminId,
        note: "Stock inicial",
      })),
  );

  const [stay] = await tx
    .insert(schema.stays)
    .values({
      propertyId: property.id,
      guestName: laLupita.stay.guestName,
      checkinDate: isoDate(laLupita.stay.checkinOffsetDays, laLupita.timezone),
      checkoutDate: isoDate(
        laLupita.stay.checkoutOffsetDays,
        laLupita.timezone,
      ),
    })
    .returning({ id: schema.stays.id });

  await insertSampleOrders(tx, property.id, stay.id, adminId, productIds);
}
