"use server";

import { InvalidLead, type LeadField, type LeadInput, TooManyRequests } from "@/core/leads/model";
import { wire } from "@/wiring";
import { tooFast } from "../lib/session";

export type LeadFormState = {
  status: "idle" | "sent" | "error";
  message?: string;
  fields?: Partial<Record<LeadField, string>>;
  /** What they typed, so an error never empties the form. */
  values?: Omit<LeadInput, "plan">;
};

export async function sendRequest(_: LeadFormState, form: FormData): Promise<LeadFormState> {
  const text = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v : "";
  };
  const values = {
    name: text("name"),
    email: text("email"),
    phone: text("phone"),
    island: text("island"),
    need: text("need"),
    timeline: text("timeline"),
    notes: text("notes"),
    consent: form.get("consent") === "yes",
  };
  // People never see this field. Something that fills it in is a robot, and is told nothing.
  if (text("website")) return { status: "sent" };
  if (await tooFast("request")) return { status: "error", message: "That was a lot of tries. Please wait a minute and send it again.", values };
  try {
    await wire().requestContractor.execute({ ...values, plan: text("plan") || null });
    return { status: "sent" };
  } catch (err) {
    if (err instanceof InvalidLead) return { status: "error", message: err.message, fields: err.fields, values };
    if (err instanceof TooManyRequests) return { status: "error", message: err.message, values };
    wire().log.error("A request could not be saved", { error: err instanceof Error ? err.name : "unknown" });
    return { status: "error", message: "We couldn't save your request just now. Please try again in a minute.", values };
  }
}
