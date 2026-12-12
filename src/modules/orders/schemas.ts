import { z } from "zod";

export const createOrderSchema = z
  .object({    propertySlug: z.string().trim().min(1),
    idempotencyKey: z.string().uuid(),
    items: z
      .array(
        z.object({
          productId: z.string().uuid(),
          quantity: z.number().int().min(1).max(99),
        }),
      )
      .min(1)
      .max(30),
    guestNote: z.string().trim().max(500).optional(),
  })
  .refine(
    (input) =>
      new Set(input.items.map((item) => item.productId)).size ===
      input.items.length,
    { message: "No repitas el mismo producto", path: ["items"] },
  );

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const relinkOrderSchema = z.object({
  stayId: z.string().uuid(),
});
