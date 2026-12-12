"use client";

import { useState } from "react";
import { useActionState } from "react";
import type { ActionState } from "@/app/admin/actions";

export type AuditProduct = {
  id: string;
  name: string;
  stock: number;
};

type AuditFormProps = {
  products: AuditProduct[];
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
};

export function AuditForm({ products, action }: AuditFormProps) {
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [reviewing, setReviewing] = useState(false);
  const [state, formAction, pending] = useActionState(action, null);

  const rows = products.map((product) => {
    const raw = counts[product.id]?.trim() ?? "";
    const counted = raw === "" ? null : Number(raw);
    return {
      product,
      counted,
      delta: counted === null || !Number.isInteger(counted) ? null : counted - product.stock,
    };
  });

  const differences = rows.filter(
    (row) => row.delta !== null && row.delta !== 0,
  );

  const hasInput = rows.some((row) => row.counted !== null);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className={reviewing ? "hidden" : "flex flex-col gap-2"}>
        {rows.map(({ product, counted, delta }) => (
          <div
            key={product.id}
            className="flex items-center justify-between gap-3 rounded-lg border border-outline-variant bg-surface-card px-4 py-3"
          >
            <div>
              <p className="text-title-md text-on-surface">{product.name}</p>
              <p className="text-body-sm text-on-surface-variant tabular-nums">
                Sistema: {product.stock}
                {counted !== null && delta !== null && delta !== 0
                  ? ` · Contado: ${counted} (${delta > 0 ? "+" : ""}${delta})`
                  : ""}
              </p>
            </div>
            <input
              name={`count:${product.id}`}
              value={counts[product.id] ?? ""}
              onChange={(event) =>
                setCounts((current) => ({
                  ...current,
                  [product.id]: event.target.value,
                }))
              }
              inputMode="numeric"
              placeholder="Contado"
              aria-label={`Conteo físico de ${product.name}`}
              className="w-24 rounded-md border border-outline bg-surface px-3 py-2 text-right text-body-md tabular-nums text-on-surface focus:border-primary focus:outline-none"
            />
          </div>
        ))}
      </div>

      {reviewing && (
        <div className="rounded-lg border border-outline-variant bg-surface-card p-4">
          <p className="text-label-md uppercase tracking-wide text-on-surface-variant">
            Resumen previo
          </p>
          {differences.length === 0 ? (
            <p className="mt-2 text-body-md text-on-surface">
              Sin diferencias. No se registrarán ajustes.
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {differences.map(({ product, counted, delta }) => (
                <li
                  key={product.id}
                  className="flex justify-between text-body-md text-on-surface tabular-nums"
                >
                  <span>
                    {product.name}: {product.stock} → {counted}
                  </span>
                  <span
                    className={
                      (delta ?? 0) < 0 ? "text-error" : "text-secondary"
                    }
                  >
                    {delta !== null && delta > 0 ? "+" : ""}
                    {delta}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-body-sm text-on-surface-variant">
            El ajuste se guarda como un movimiento compensatorio; no se borra ni
            edita el historial.
          </p>
        </div>
      )}

      {state?.error && (
        <p role="alert" className="text-label-sm text-error">
          {state.error}
        </p>
      )}
      {state?.message && (
        <div className="rounded-md bg-secondary-container px-3 py-2 text-body-sm text-on-secondary-container">
          <p>{state.message}</p>
          {state.adjustments?.map((adjustment) => (
            <p key={`${adjustment.name}-${adjustment.delta}`} className="tabular-nums">
              {adjustment.name}: {adjustment.delta > 0 ? "+" : ""}
              {adjustment.delta}
            </p>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {!reviewing ? (
          <button
            type="button"
            onClick={() => setReviewing(true)}
            disabled={!hasInput}
            className="rounded-full bg-primary px-5 py-3 text-label-lg text-on-primary transition-opacity duration-150 hover:opacity-95 disabled:opacity-40"
          >
            Revisar resumen
          </button>
        ) : (
          <>
            <button
              type="submit"
              disabled={pending || differences.length === 0}
              className="rounded-full bg-primary px-5 py-3 text-label-lg text-on-primary transition-opacity duration-150 hover:opacity-95 disabled:opacity-40"
            >
              {pending ? "Guardando..." : "Confirmar ajuste de stock"}
            </button>
            <button
              type="button"
              onClick={() => setReviewing(false)}
              className="rounded-full border border-outline px-4 py-2.5 text-label-md text-on-surface-variant transition-colors duration-150 hover:bg-surface-subtle"
            >
              Editar conteos
            </button>
          </>
        )}
      </div>
    </form>
  );
}
