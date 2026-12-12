"use client";

import { useActionState } from "react";
import { loginAction } from "@/app/admin/actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, null);

  return (
    <form action={formAction} className="flex w-full flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="text-label-md text-on-surface-variant">Email</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          className="rounded-md border border-outline bg-surface-card px-3 py-2 text-body-md text-on-surface focus:border-primary focus:outline-none"
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-label-md text-on-surface-variant">
          Contraseña
        </span>
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="rounded-md border border-outline bg-surface-card px-3 py-2 text-body-md text-on-surface focus:border-primary focus:outline-none"
        />
      </label>

      {state?.error && (
        <p role="alert" className="text-label-sm text-error">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-1 rounded-full bg-primary px-5 py-3 text-label-lg text-on-primary transition-opacity duration-150 hover:opacity-95 disabled:opacity-60"
      >
        {pending ? "Ingresando..." : "Ingresar"}
      </button>
    </form>
  );
}
