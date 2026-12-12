import { logoutAction } from "@/app/admin/actions";
import { AdminNav } from "./admin-nav";

type AdminShellProps = {
  title: string;
  children: React.ReactNode;
};

export function AdminShell({ title, children }: AdminShellProps) {
  return (
    <div className="min-h-dvh bg-surface">
      <header className="sticky top-0 z-20 border-b border-outline-variant bg-surface">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-5 py-3">
          <div>
            <p className="font-mono text-label-md uppercase tracking-[0.2em] text-on-surface-variant">
              StayLedger
            </p>
            <h1 className="font-display text-title-lg font-semibold text-on-surface">
              {title}
            </h1>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="rounded-full border border-outline px-3 py-1.5 text-label-md text-on-surface-variant transition-colors duration-150 hover:bg-surface-subtle"
            >
              Salir
            </button>
          </form>
        </div>
        <div className="mx-auto w-full max-w-5xl px-5 pb-2">
          <AdminNav />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-5 py-6">{children}</main>
    </div>
  );
}
