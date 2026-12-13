import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { ActionForm } from "@/components/admin/action-form";
import {
  relinkOrderAction,
  settleOrderAction,
} from "@/app/admin/actions";
import { formatARS } from "@/lib/money";
import { getDashboard, getRelinkStays, listOrders } from "../data";
import { requireAdminPage } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Pedidos · hostkit",
};

function OrdersSkeleton() {
  return <div className="h-64 animate-pulse rounded-lg bg-surface-subtle" />;
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

async function Orders() {
  await requireAdminPage();

  const data = await getDashboard();
  const [pending, paid] = await Promise.all([
    listOrders("PENDING_PAYMENT"),
    listOrders("PAID", 20),
  ]);

  const relinkStays = data ? await getRelinkStays(data.property.id) : [];

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h2 className="mb-3 text-title-lg text-on-surface">
          Pendientes de pago
        </h2>
        {pending.length === 0 ? (
          <p className="rounded-lg border border-outline-variant bg-surface-card p-5 text-body-md text-on-surface-variant">
            No hay pedidos pendientes.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {pending.map((order) => (
              <li
                key={order.id}
                className="rounded-lg border border-outline-variant bg-surface-card p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-title-lg text-on-surface">
                      Pedido #{order.id} ·{" "}
                      {order.stayGuest ?? "Sin estadía asignada"}
                    </p>
                    <p className="text-body-sm text-on-surface-variant">
                      {formatDate(order.createdAt)} ·{" "}
                      {order.items
                        .map((item) => `${item.quantity}x ${item.name}`)
                        .join(", ")}
                    </p>
                  </div>
                  <p className="font-display text-title-lg font-semibold tabular-nums text-on-surface">
                    {formatARS(order.totalCents)}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-start gap-3">
                  <ActionForm
                    action={settleOrderAction}
                    submitLabel="Marcar como pagado"
                    className="flex flex-col gap-1.5"
                  >
                    <input type="hidden" name="orderId" value={order.id} />
                  </ActionForm>

                  {!order.stayId && relinkStays.length > 0 && (
                    <ActionForm
                      action={relinkOrderAction}
                      submitLabel="Vincular a estadía"
                      className="flex flex-col gap-1.5"
                      buttonClassName="rounded-full border border-outline px-4 py-2 text-label-md text-on-surface-variant transition-colors duration-150 hover:bg-surface-subtle disabled:opacity-60"
                    >
                      <input type="hidden" name="orderId" value={order.id} />
                      <label className="flex items-center gap-2 text-body-sm text-on-surface-variant">
                        Estadía
                        <select
                          name="stayId"
                          className="rounded-md border border-outline bg-surface px-2 py-1.5 text-body-sm text-on-surface"
                        >
                          {relinkStays.map((stay) => (
                            <option key={stay.id} value={stay.id}>
                              {stay.guestName} · {stay.checkinDate} →{" "}
                              {stay.checkoutDate}
                            </option>
                          ))}
                        </select>
                      </label>
                    </ActionForm>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-title-lg text-on-surface">Pagados</h2>
        {paid.length === 0 ? (
          <p className="rounded-lg border border-outline-variant bg-surface-card p-5 text-body-md text-on-surface-variant">
            Todavía no liquidaste pedidos.
          </p>
        ) : (
          <ul className="rounded-lg border border-outline-variant bg-surface-card">
            {paid.map((order) => (
              <li
                key={order.id}
                className="flex items-center justify-between gap-3 border-b border-outline-variant px-5 py-3 last:border-b-0"
              >
                <div>
                  <p className="text-title-md text-on-surface">
                    Pedido #{order.id} · {order.stayGuest ?? "Sin estadía"}
                  </p>
                  <p className="text-body-sm text-on-surface-variant">
                    {order.items
                      .map((item) => `${item.quantity}x ${item.name}`)
                      .join(", ")}
                  </p>
                </div>
                <span className="text-title-md tabular-nums text-secondary">
                  {formatARS(order.totalCents)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <AdminShell title="Pedidos">
      <Suspense fallback={<OrdersSkeleton />}>
        <Orders />
      </Suspense>
    </AdminShell>
  );
}
