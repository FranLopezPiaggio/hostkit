import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { formatARS } from "@/lib/money";
import { Suspense } from "react";
import { CalendarDays, Inbox, TriangleAlert } from "lucide-react";
import { getDashboard, listOrders } from "./data";
import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Estadías y Consumos · hostkit",
};

function formatRange(checkin: string, checkout: string): string {
  const formatter = new Intl.DateTimeFormat("es-AR", {
    day: "numeric",
    month: "short",
  });
  return `${formatter.format(new Date(`${checkin}T00:00:00Z`))} – ${formatter.format(new Date(`${checkout}T00:00:00Z`))}`;
}

function AdminSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-28 animate-pulse rounded-lg bg-surface-subtle" />
      <div className="h-40 animate-pulse rounded-lg bg-surface-subtle" />
    </div>
  );
}

async function Dashboard() {
  await requireAdminPage();

  const data = await getDashboard();

  if (!data) {
    return (
      <p className="rounded-lg border border-outline-variant bg-surface-card p-5 text-body-md text-on-surface-variant">
        Todavía no hay propiedades cargadas.
      </p>
    );
  }

  const pending = await listOrders("PENDING_PAYMENT", 5);

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-lg border border-outline-variant bg-surface-card p-5">
        <div className="flex items-center gap-2 text-on-surface-variant">
          <CalendarDays className="size-4" aria-hidden="true" />
          <span className="text-label-md uppercase tracking-wide">
            Estadía activa
          </span>
        </div>
        {data.activeStay ? (
          <>
            <p className="mt-2 font-display text-headline-md font-semibold text-on-surface">
              {data.activeStay.guestName}
            </p>
            <p className="mt-1 text-body-md tabular-nums text-on-surface-variant">
              {formatRange(
                data.activeStay.checkinDate,
                data.activeStay.checkoutDate,
              )}
            </p>
          </>
        ) : (
          <p className="mt-2 text-body-lg text-on-surface-variant">
            Sin estadía cargada para hoy.
          </p>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <Link
          href="/admin/pedidos"
          className="rounded-lg border border-outline-variant bg-surface-card p-4 transition-colors duration-150 hover:bg-surface-subtle"
        >
          <div className="flex items-center gap-2 text-on-surface-variant">
            <Inbox className="size-4" aria-hidden="true" />
            <span className="text-label-md">Pendientes de pago</span>
          </div>
          <p className="mt-2 font-display text-headline-lg font-semibold tabular-nums text-on-surface">
            {data.pendingCount}
          </p>
        </Link>
        <Link
          href="/admin/pedidos"
          className="rounded-lg border border-outline-variant bg-surface-card p-4 transition-colors duration-150 hover:bg-surface-subtle"
        >
          <div className="flex items-center gap-2 text-on-surface-variant">
            <TriangleAlert className="size-4" aria-hidden="true" />
            <span className="text-label-md">Sin estadía asignada</span>
          </div>
          <p className="mt-2 font-display text-headline-lg font-semibold tabular-nums text-on-surface">
            {data.orphanCount}
          </p>
        </Link>
        <div className="rounded-lg border border-outline-variant bg-surface-card p-4">
          <span className="text-label-md text-on-surface-variant">
            Cobrado hoy
          </span>
          <p className="mt-2 font-display text-headline-lg font-semibold tabular-nums text-secondary">
            {formatARS(data.paidTodayCents)}
          </p>
        </div>
      </section>

      <section className="rounded-lg border border-outline-variant bg-surface-card">
        <div className="flex items-center justify-between border-b border-outline-variant px-5 py-3">
          <h2 className="text-title-lg text-on-surface">Últimos pedidos</h2>
          <Link
            href="/admin/pedidos"
            className="text-label-md text-primary hover:underline"
          >
            Ver todos
          </Link>
        </div>
        {pending.length === 0 ? (
          <p className="px-5 py-6 text-body-md text-on-surface-variant">
            No hay pedidos pendientes.
          </p>
        ) : (
          <ul>
            {pending.map((order) => (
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
                <span className="text-title-md tabular-nums text-on-surface">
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

export default function AdminHomePage() {
  return (
    <AdminShell title="Estadías y Consumos">
      <Suspense fallback={<AdminSkeleton />}>
        <Dashboard />
      </Suspense>
    </AdminShell>
  );
}
