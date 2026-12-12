import { z } from "zod";

export const auditSchema = z.object({
  counts: z
    .array(
      z.object({
        productId: z.string().uuid(),
        countedQty: z.number().int().min(0).max(9999),
      }),
    )
    .min(1)
    .max(200),
});

export type AuditInput = z.infer<typeof auditSchema>;
