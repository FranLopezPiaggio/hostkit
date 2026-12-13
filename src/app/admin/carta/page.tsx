import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { ActionForm } from "@/components/admin/action-form";
import {
  createProductAction,
  restockAction,
  toggleProductAction,
} from "@/app/admin/actions";
import { formatARS } from "@/lib/money";
import { getCatalog } from "../data";
import { requireAdminPage } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Carta · hostkit",
};

function CatalogSkeleton() {
  return <div className="h-64 animate-pulse rounded-lg bg-surface-subtle" />;
}

const inputClassName =
  "rounded-md border border-outline bg-surface px-3 py-2 text-body-md text-on-surface focus:border-primary focus:outline-none";

async function Catalog() {
  await requireAdminPage();

  const products = await getCatalog();

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-lg border border-outline-variant bg-surface-card p-5">
        <h2 className="text-title-lg text-on-surface">Nuevo producto</h2>
        <ActionForm
          action={createProductAction}
          submitLabel="Crear producto"
          className="mt-3 grid gap-3 sm:grid-cols-2"
          buttonClassName="rounded-full bg-primary px-5 py-2.5 text-label-md text-on-primary transition-opacity duration-150 hover:opacity-95 disabled:opacity-60 sm:col-span-2 sm:justify-self-start"
        >
          <input name="sku" required placeholder="SKU" className={inputClassName} />
          <input name="name" required placeholder="Nombre" className={inputClassName} />
          <input name="origin" required placeholder="Origen (ej: Valle de Uco · Malbec)" className={inputClassName} />
          <input
            name="priceArs"
            type="number"
            min="1"
            step="1"
            required
            placeholder="Precio en pesos (ej: 28500)"
            className={inputClassName}
          />
          <textarea
            name="description"
            required
            rows={2}
            placeholder="Descripción"
            className={`${inputClassName} sm:col-span-2`}
          />
        </ActionForm>
      </section>

      <section>
        <h2 className="mb-3 text-title-lg text-on-surface">
          Carta actual ({products.length})
        </h2>
        {products.length === 0 ? (
          <p className="rounded-lg border border-outline-variant bg-surface-card p-5 text-body-md text-on-surface-variant">
            Todavía no hay productos en la carta.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {products.map((product) => (
              <li
                key={product.id}
                className="rounded-lg border border-outline-variant bg-surface-card p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-title-lg text-on-surface">
                      {product.name}{" "}
                      {!product.active && (
                        <span className="rounded-full bg-surface-subtle px-2 py-0.5 align-middle text-label-sm text-on-surface-variant">
                          Pausado
                        </span>
                      )}
                    </p>
                    <p className="text-body-sm text-on-surface-variant">
                      {product.origin} · SKU {product.sku} · Stock:{" "}
                      <span className="tabular-nums">{product.stock}</span>
                    </p>
                  </div>
                  <p className="font-display text-title-lg font-semibold tabular-nums text-on-surface">
                    {formatARS(product.priceCents)}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-start gap-4">
                  <ActionForm
                    action={restockAction}
                    submitLabel="Reponer"
                    className="flex items-end gap-2"
                  >
                    <input type="hidden" name="productId" value={product.id} />
                    <label className="flex flex-col gap-1 text-label-sm text-on-surface-variant">
                      Cantidad
                      <input
                        name="quantity"
                        type="number"
                        min="1"
                        step="1"
                        required
                        className="w-20 rounded-md border border-outline bg-surface px-2 py-1.5 text-body-sm tabular-nums text-on-surface"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-label-sm text-on-surface-variant">
                      Nota
                      <input
                        name="note"
                        placeholder="Opcional"
                        className="w-44 rounded-md border border-outline bg-surface px-2 py-1.5 text-body-sm text-on-surface"
                      />
                    </label>
                  </ActionForm>

                  <ActionForm
                    action={toggleProductAction}
                    submitLabel={product.active ? "Pausar" : "Activar"}
                    className="flex flex-col gap-1.5"
                    buttonClassName="rounded-full border border-outline px-4 py-2 text-label-md text-on-surface-variant transition-colors duration-150 hover:bg-surface-subtle disabled:opacity-60"
                  >
                    <input type="hidden" name="productId" value={product.id} />
                    <input
                      type="hidden"
                      name="active"
                      value={product.active ? "false" : "true"}
                    />
                  </ActionForm>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function CatalogPage() {
  return (
    <AdminShell title="Carta">
      <Suspense fallback={<CatalogSkeleton />}>
        <Catalog />
      </Suspense>
    </AdminShell>
  );
}
