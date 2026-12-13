import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AuditForm,
  type AuditProduct,
} from "@/components/admin/audit-form";
import { auditAction } from "@/app/admin/actions";
import { getAuditProducts } from "../data";
import { requireAdminPage } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Auditoría de stock · hostkit",
};

function AuditSkeleton() {
  return <div className="h-64 animate-pulse rounded-lg bg-surface-subtle" />;
}

async function Audit() {
  await requireAdminPage();

  const products = await getAuditProducts();

  const auditProducts: AuditProduct[] = products.map((product) => ({
    id: product.id,
    name: product.name,
    stock: product.stock,
  }));

  return (
    <div className="flex flex-col gap-4">
      <p className="text-body-md text-on-surface-variant">
        Contá físicamente cada producto. Al confirmar, el sistema registra un
        movimiento <span className="font-semibold">AUDIT_ADJUSTMENT</span> con la
        diferencia; el historial queda intacto.
      </p>
      <AuditForm products={auditProducts} action={auditAction} />
    </div>
  );
}

export default function AuditPage() {
  return (
    <AdminShell title="Auditoría de stock">
      <Suspense fallback={<AuditSkeleton />}>
        <Audit />
      </Suspense>
    </AdminShell>
  );
}
