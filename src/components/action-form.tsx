"use client";

import { useActionState } from "react";

export type ActionState = { ok: boolean; message: string } | null;
type Action = (prev: ActionState, form: FormData) => Promise<ActionState>;

/** A form with one main button that says what happened underneath. */
export function ActionForm({ action, submit, busy, className = "", button = "btn-primary", children }: { action: Action; submit: string; busy: string; className?: string; button?: string; children?: React.ReactNode }) {
  const [state, run, pending] = useActionState(action, null);
  return (
    <form action={run} className={className}>
      {children}
      <button type="submit" disabled={pending} className={`${button} max-sm:w-full`}>{pending ? busy : submit}</button>
      <p role="status" className={`text-base ${state ? "mt-3" : ""} ${state?.ok ? "text-good" : "text-bad"}`}>{state?.message}</p>
    </form>
  );
}
