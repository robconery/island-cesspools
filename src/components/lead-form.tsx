"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { type LeadFormState, sendRequest } from "@/app/request/actions";
import { type LeadField, NEEDS, TIMELINES } from "@/core/leads/model";
import { ISLANDS } from "@/core/plan/model";

const START: LeadFormState = { status: "idle" };

export function LeadForm({ plan = "", island = "", timeline = "", need = "" }: { plan?: string; island?: string; timeline?: string; need?: string }) {
  const [state, action, pending] = useActionState(sendRequest, START);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.status === "sent") box.current?.focus();
    if (state.status === "error") {
      const first = box.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? box.current?.querySelector<HTMLElement>('[role="alert"]');
      first?.focus();
    }
  }, [state]);

  if (state.status === "sent") {
    return (
      <div ref={box} tabIndex={-1} className="rounded-3xl bg-card p-7 outline-none sm:p-10">
        <h3 className="title">Mahalo. We have your request.</h3>
        <p className="mt-4 text-lg text-ink-2">We&apos;ll look for someone licensed on your island and email you before we share anything. Look for our confirmation in your inbox. If it doesn&apos;t come, we still have your request.</p>
        <Link href="/guides/how-it-works" className="link mt-5 inline-flex min-h-11 items-center">See what happens in a conversion</Link>
      </div>
    );
  }

  const v = state.values;
  const err = (f: LeadField) => state.fields?.[f];
  const attrs = (f: LeadField) => ({ id: `lead-${f}`, name: f, "aria-invalid": err(f) ? true : undefined, "aria-describedby": err(f) ? `lead-${f}-error` : undefined });
  const field = "field mt-1.5 aria-invalid:border-bad aria-invalid:ring-1 aria-invalid:ring-bad";

  return (
    <div ref={box} className="rounded-3xl bg-card p-6 sm:p-9">
      <form action={action} noValidate className="grid gap-5 sm:grid-cols-2" key={JSON.stringify(v ?? {})}>
        {state.status === "error" && <p role="alert" tabIndex={-1} className="rounded-2xl bg-bad/8 px-4 py-3 text-bad outline-none sm:col-span-2">{state.message}</p>}
        <input type="hidden" name="plan" value={plan} />
        <div className="hidden" aria-hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>

        <Field f="name" label="Name" error={err("name")}><input {...attrs("name")} autoComplete="name" defaultValue={v?.name} className={field} /></Field>
        <Field f="email" label="Email" error={err("email")}><input {...attrs("email")} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" defaultValue={v?.email} className={field} /></Field>
        <Field f="need" label="What you need" error={err("need")}>
          <select {...attrs("need")} defaultValue={v?.need ?? need} className={field}>
            <option value="" disabled>Choose one</option>
            {NEEDS.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
          </select>
        </Field>
        <Field f="timeline" label="When" error={err("timeline")}>
          <select {...attrs("timeline")} defaultValue={v?.timeline ?? timeline} className={field}>
            <option value="" disabled>Choose one</option>
            {TIMELINES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </Field>
        <Field f="island" label="Island" error={err("island")}>
          <select {...attrs("island")} defaultValue={v?.island ?? island} className={field}>
            <option value="" disabled>Choose one</option>
            {ISLANDS.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
        </Field>
        <Field f="phone" label="Phone (optional)" error={err("phone")}><input {...attrs("phone")} type="tel" autoComplete="tel" defaultValue={v?.phone} className={field} /></Field>
        <div className="sm:col-span-2">
          <Field f="notes" label="Anything else? (optional)" error={err("notes")}><textarea {...attrs("notes")} rows={3} defaultValue={v?.notes} className={`${field} py-3`} /></Field>
        </div>
        <div className="sm:col-span-2">
          <label className="flex min-h-11 cursor-pointer items-start gap-3">
            <input {...attrs("consent")} type="checkbox" value="yes" defaultChecked={v?.consent} className="mt-0.5 size-6 shrink-0 accent-accent" />
            <span className="text-base">You may share these details with one licensed contractor or engineer at a time, after you email me about them.</span>
          </label>
          {err("consent") && <p id="lead-consent-error" className="mt-1.5 text-base text-bad">{err("consent")}</p>}
        </div>
        <button type="submit" disabled={pending} className="btn-primary sm:col-span-2">{pending ? "Sending your request" : "Send my request"}</button>
        <p className="text-base text-ink-2 sm:col-span-2">Free for homeowners. Contractors may pay us for an introduction. <Link href="/privacy" className="link">Privacy</Link></p>
      </form>
    </div>
  );
}

function Field({ f, label, error, children }: { f: LeadField; label: string; error: string | undefined; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={`lead-${f}`} className="font-semibold">{label}</label>
      {children}
      {error && <p id={`lead-${f}-error`} className="mt-1.5 text-base text-bad">{error}</p>}
    </div>
  );
}
