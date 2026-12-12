import { z } from "zod";

export const createProductSchema = z.object({
  sku: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(600),
  origin: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(40).default("vinos"),
  priceCents: z.number().int().nonnegative(),
  imageUrl: z.string().trim().min(1).nullable().optional(),
  active: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export const updateProductSchema = createProductSchema.partial();

export const restockSchema = z.object({
  quantity: z.number().int().positive(),
  note: z.string().trim().max(300).optional(),
});
