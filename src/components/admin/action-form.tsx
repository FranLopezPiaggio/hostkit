"use client";

import { useActionState } from "react";
import type { ReactNode } from "react";
import type { ActionState } from "@/app/admin/actions";

type ActionFormProps = {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  submitLabel: string;
  children?: ReactNode;
  className?: string;
  buttonClassName?: string;
  pendingLabel?: string;
};

export function ActionForm({
  action,
  submitLabel,
  children,
  className = "flex flex-col gap-2",
  buttonClassName = "rounded-full bg-primary px-4 py-2 text-label-md text-on-primary transition-opacity duration-150 hover:opacity-95 disabled:opacity-60",
  pendingLabel = "Guardando...",
}: ActionFormProps) {
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <form action={formAction} className={className}>
      {children}
      {state?.error && (
        <p role="alert" className="text-label-sm text-error">
          {state.error}
        </p>
      )}
      {state?.message && (
        <p className="text-label-sm text-secondary">{state.message}</p>
      )}
      <button type="submit" disabled={pending} className={buttonClassName}>
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}
