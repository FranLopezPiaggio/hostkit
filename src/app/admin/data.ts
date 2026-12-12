import { asc, desc, eq, inArray, isNull, and, sql } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/db";
import {
  orderItems,
  orders,
  properties,
  stays,
} from "@/db/schema";
import { listProducts } from "@/modules/catalog/products";
import { resolveActiveStay } from "@/modules/stays/stays";

async function currentProperty() {
  await connection();
  const db = getDb();
  const [property] = await db
    .select()
    .from(properties)
    .orderBy(asc(properties.createdAt))
    .limit(1);

  return property ?? null;
}

export type AdminOrder = {
  id: number;
  status: "PENDING_PAYMENT" | "PAID";
  totalCents: number;
  createdAt: Date;
  stayGuest: string | null;
  stayId: string | null;
  items: { name: string; quantity: number }[];
};

export type DashboardData = {
  property: typeof properties.$inferSelect;
  activeStay: typeof stays.$inferSelect | null;
  pendingCount: number;
  orphanCount: number;
  paidTodayCents: number;
};

export async function getDashboard(): Promise<DashboardData | null> {
  const property = await currentProperty();
  if (!property) return null;

  const db = getDb();
  const activeStay = await resolveActiveStay(db, property.id, property.timezone);

  const [pending] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(orders)
    .where(
      and(eq(orders.propertyId, property.id), eq(orders.status, "PENDING_PAYMENT")),
    );

  const [orphan] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(orders)
    .where(
      and(
        eq(orders.propertyId, property.id),
        eq(orders.status, "PENDING_PAYMENT"),
        isNull(orders.stayId),
      ),
    );

  const [paidToday] = await db
    .select({ total: sql<number>`coalesce(sum(${orders.totalCents}), 0)::int` })
    .from(orders)
    .where(
      and(
        eq(orders.propertyId, property.id),
        eq(orders.status, "PAID"),
        sql`${orders.paidAt} >= current_date`,
      ),
    );

  return {
    property,
    activeStay,
    pendingCount: pending?.total ?? 0,
    orphanCount: orphan?.total ?? 0,
    paidTodayCents: paidToday?.total ?? 0,
  };
}

export async function listOrders(
  status: "PENDING_PAYMENT" | "PAID",
  limit = 50,
): Promise<AdminOrder[]> {
  await connection();
  const db = getDb();

  const rows = await db
    .select({
      id: orders.id,
      status: orders.status,
      totalCents: orders.totalCents,
      createdAt: orders.createdAt,
      stayGuest: stays.guestName,
      stayId: orders.stayId,
    })
    .from(orders)
    .leftJoin(stays, eq(orders.stayId, stays.id))
    .where(eq(orders.status, status))
    .orderBy(desc(orders.createdAt))
    .limit(limit);

  if (rows.length === 0) return [];

  const items = await db
    .select()
    .from(orderItems)
    .where(inArray(orderItems.orderId, rows.map((row) => row.id)));

  return rows.map((row) => ({
    id: row.id,
    status: row.status,
    totalCents: row.totalCents,
    createdAt: row.createdAt,
    stayGuest: row.stayGuest,
    stayId: row.stayId,
    items: items
      .filter((item) => item.orderId === row.id)
      .map((item) => ({
        name: item.productNameSnapshot,
        quantity: item.quantity,
      })),
  }));
}

export async function getRelinkStays(
  propertyId: string,
  limit = 20,
) {
  return getDb()
    .select({
      id: stays.id,
      guestName: stays.guestName,
      checkinDate: stays.checkinDate,
      checkoutDate: stays.checkoutDate,
    })
    .from(stays)
    .where(eq(stays.propertyId, propertyId))
    .orderBy(desc(stays.checkinDate))
    .limit(limit);
}

export async function getCatalog() {
  await connection();
  return listProducts(getDb(), { includeInactive: true });
}

export async function getAuditProducts() {
  await connection();
  return listProducts(getDb(), { category: "vinos" });
}
