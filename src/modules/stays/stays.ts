import { and, desc, eq, gt, lte } from "drizzle-orm";
import type { Db } from "@/db";
import { stays } from "@/db/schema";
import { NotFoundError, ValidationError } from "@/lib/errors";

export function todayInTimeZone(timeZone: string, now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export async function resolveActiveStay(
  db: Db,
  propertyId: string,
  timeZone: string,
  now = new Date(),
) {
  const today = todayInTimeZone(timeZone, now);

  const [stay] = await db
    .select()
    .from(stays)
    .where(
      and(
        eq(stays.propertyId, propertyId),
        lte(stays.checkinDate, today),
        gt(stays.checkoutDate, today),
      ),
    )
    .orderBy(desc(stays.checkinDate))
    .limit(1);

  return stay ?? null;
}

export type NewStayInput = {
  propertyId: string;
  guestName: string;
  checkinDate: string;
  checkoutDate: string;
  notes?: string;
};

export async function createStay(db: Db, input: NewStayInput) {
  if (input.checkoutDate <= input.checkinDate) {
    throw new ValidationError("El checkout debe ser posterior al checkin");
  }

  const [stay] = await db.insert(stays).values(input).returning();
  return stay;
}

export async function getStay(db: Db, id: string) {
  const [stay] = await db
    .select()
    .from(stays)
    .where(eq(stays.id, id))
    .limit(1);

  if (!stay) throw new NotFoundError("Estadía no encontrada");
  return stay;
}

export async function listStays(db: Db, propertyId: string) {
  return db
    .select()
    .from(stays)
    .where(eq(stays.propertyId, propertyId))
    .orderBy(desc(stays.checkinDate));
}
