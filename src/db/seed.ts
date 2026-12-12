import { eq } from "drizzle-orm";
import type { Db } from "./index";
import * as schema from "./schema";
import { hashPassword } from "../lib/password";

const SLUG = "casa-los-aromos";
const TIMEZONE = "America/Argentina/Buenos_Aires";

function isoDate(offsetDays: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(date);
}

const WINES = [
  {
    sku: "rutini-malbec",
    name: "Rutini Colección Malbec",
    origin: "Valle de Uco · Malbec",
    description:
      "Fruta roja madura, notas de cacao y roble sutil. Ideal para la parrilla.",
    priceCents: 2_850_000,
    stock: 6,
  },
  {
    sku: "luigi-bosca-chardonnay",
    name: "Luigi Bosca Chardonnay",
    origin: "Luján de Cuyo · Blanco",
    description:
      "Fresco, cítrico y equilibrado, con final cremoso para la tarde en la pileta.",
    priceCents: 1_830_000,
    stock: 4,
  },
  {
    sku: "barda-pinot-noir",
    name: "Barda Pinot Noir",
    origin: "Patagonia · Pinot Noir",
    description:
      "Elegante, liviano y mineral, con aromas a cereza fresca y tierra húmeda.",
    priceCents: 3_200_000,
    stock: 3,
  },
  {
    sku: "el-enemigo-cabernet-franc",
    name: "El Enemigo Cabernet Franc",
    origin: "Gualtallary · Cabernet Franc",
    description:
      "Especiado y profundo, con dejos de pimienta negra y frutos del bosque.",
    priceCents: 2_640_000,
    stock: 0,
  },
  {
    sku: "cruzat-brut-nature",
    name: "Cruzat Cuvée Brut Nature",
    origin: "Mendoza · Espumante",
    description:
      "Burbuja fina, pan tostado y manzana verde. Seco y muy refrescante.",
    priceCents: 2_190_000,
    stock: 2,
  },
];

const AMENITIES = [
  {
    label: "Pileta climatizada",
    description: "Solárium con reposeras y toallones listos",
    icon: "pool",
  },
  {
    label: "Parrilla y galería",
    description: "Leña y carbón de cortesía en el baulero",
    icon: "outdoor_grill",
  },
  {
    label: "Cocina equipada",
    description: "Cafetera Nespresso, copas de cristal y vajilla completa",
    icon: "kitchen",
  },
  {
    label: "Ropa blanca",
    description: "Sábanas de algodón peinado y juegos extra de toallas",
    icon: "bed",
  },
  {
    label: "Aire acondicionado",
    description: "Equipos frío/calor independientes en living y cuartos",
    icon: "ac_unit",
  },
];

const RULES = [
  "Bajá la música después de las 23:00 hs para cuidar el descanso del barrio.",
  "No se fuma adentro de la casa; en la galería y el jardín hay ceniceros.",
  "La pileta no tiene cerco perimetral: si vienen con chicos, tenelos a la vista.",
  "Si querés invitar a alguien a comer un asado, avisanos antes por WhatsApp.",
  "Al hacer el checkout, dejá las llaves sobre la mesa del living y cerrá el portón.",
];

async function insertSampleOrders(
  tx: Db,
  propertyId: string,
  stayId: string,
  adminId: string,
  productIds: Record<string, string>,
): Promise<void> {
  const wines = WINES.slice(0, 3);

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
    .where(eq(schema.properties.slug, SLUG))
    .limit(1);

  if (existing) return;

  const email = process.env.ADMIN_EMAIL ?? "duena@stayledger.local";
  const password = process.env.ADMIN_PASSWORD ?? "cambiame";

  const [admin] = await tx
    .insert(schema.users)
    .values({
      email,
      name: "Anfitriona",
      passwordHash: await hashPassword(password),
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

  const [property] = await tx
    .insert(schema.properties)
    .values({
      slug: SLUG,
      name: "Casa Los Aromos",
      address: "Los Aromos 120, Mar de las Pampas",
      description:
        "Una casa de campo entre pinos, a diez minutos de la playa. Pileta climatizada, galería con parrilla y silencio de verdad.",
      wifiSsid: "Casa_Los_Aromos_5G",
      wifiPassword: "Aromos2026",
      checkinTime: "15:00",
      checkoutTime: "11:00",
      images: [
        "/images/hero.avif",
        "/images/frente-tarde.avif",
        "/images/pileta-atardecer.avif",
        "/images/living-tv.avif",
        "/images/comedor.avif",
        "/images/barra-cocina.avif",
        "/images/dormitorio-mat.avif",
        "/images/galeria-pileta.avif",
      ],
      rules: RULES,
    })
    .returning({ id: schema.properties.id });

  await tx.insert(schema.propertyAmenities).values(
    AMENITIES.map((amenity, index) => ({
      propertyId: property.id,
      ...amenity,
      sortOrder: index,
    })),
  );

  const insertedProducts = await tx
    .insert(schema.products)
    .values(
      WINES.map((wine, index) => ({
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
    WINES.filter((wine) => wine.stock > 0).map((wine) => ({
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
      guestName: "Familia Pérez",
      checkinDate: isoDate(-2),
      checkoutDate: isoDate(2),
    })
    .returning({ id: schema.stays.id });

  await insertSampleOrders(tx, property.id, stay.id, adminId, productIds);
}
