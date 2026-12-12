import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = {
  title: "Ingresar · StayLedger",
};

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface px-5 py-16">
      <div className="w-full max-w-sm rounded-lg border border-outline-variant bg-surface-card p-6">
        <p className="font-mono text-label-md uppercase tracking-[0.2em] text-on-surface-variant">
          StayLedger
        </p>
        <h1 className="mt-1 font-display text-headline-lg font-semibold text-on-surface">
          Panel de la dueña
        </h1>
        <p className="mb-5 mt-1 text-body-sm text-on-surface-variant">
          Gestión de estadías, consumos y stock.
        </p>
        <LoginForm />
        <Link
          href="/"
          className="mt-5 inline-block text-label-md text-on-surface-variant hover:underline"
        >
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
