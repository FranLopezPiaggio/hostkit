import { asc, eq } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/db";
import { properties, propertyAmenities } from "@/db/schema";

export type PropertyGuide = {
  property: typeof properties.$inferSelect;
  amenities: (typeof propertyAmenities.$inferSelect)[];
};

export async function getPropertyGuide(
  slug: string,
): Promise<PropertyGuide | null> {
  await connection();

  const db = getDb();

  const [property] = await db
    .select()
    .from(properties)
    .where(eq(properties.slug, slug))
    .limit(1);

  if (!property) return null;

  const amenities = await db
    .select()
    .from(propertyAmenities)
    .where(eq(propertyAmenities.propertyId, property.id))
    .orderBy(asc(propertyAmenities.sortOrder));

  return { property, amenities };
}
