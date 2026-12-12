import { withTransaction } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { apiError, readJson } from "@/lib/http";
import { applyAudit } from "@/modules/inventory/audit";
import { auditSchema } from "@/modules/inventory/schemas";

export async function POST(request: Request) {
  try {
    const session = await requireAdmin();
    const input = auditSchema.parse(await readJson(request));

    const adjustments = await withTransaction((tx) =>
      applyAudit(tx, input.counts, session.userId),
    );

    return Response.json({ adjustments });
  } catch (error) {
    return apiError(error);
  }
}
