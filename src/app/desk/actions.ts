"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/components/action-form";
import { InvalidContractor } from "@/core/contractors/model";
import { CannotSend, MatchNotFound } from "@/core/matching/model";
import { InvalidReview } from "@/core/reviews/model";
import { wire } from "@/wiring";
import { requireOwner } from "../lib/session";

const text = (form: FormData, k: string) => {
  const v = form.get(k);
  return typeof v === "string" ? v : "";
};
const texts = (form: FormData, k: string) => form.getAll(k).filter((v): v is string => typeof v === "string");

/** Runs one desk command and turns a refusal into a message for the form. */
async function run(work: () => Promise<unknown>, done: string): Promise<ActionState> {
  await requireOwner();
  try {
    await work();
  } catch (err) {
    if (err instanceof CannotSend || err instanceof InvalidContractor || err instanceof InvalidReview || err instanceof MatchNotFound) return { ok: false, message: err.message };
    wire().log.error("A desk action failed", { error: err instanceof Error ? err.name : "unknown" });
    return { ok: false, message: "That didn't work. Try again in a minute." };
  }
  revalidatePath("/desk", "layout");
  return { ok: true, message: done };
}

export async function sendMatchesAction(_: ActionState, form: FormData) {
  return run(() => wire().sendMatches.execute({ leadId: text(form, "lead"), contractorIds: texts(form, "contractor") }), "Sent. They'll choose who to meet.");
}

export async function findMatchesAction(_: ActionState, form: FormData) {
  return run(() => wire().suggestMatches.execute({ leadId: text(form, "lead") }), "Checked the list. Anyone new who fits is shown here.");
}

export async function askForReviewAction(_: ActionState, form: FormData) {
  return run(() => wire().askForReview.execute({ leadId: text(form, "lead"), contractorId: text(form, "contractor") }), "Review request sent.");
}

export async function decideReviewAction(_: ActionState, form: FormData) {
  return run(() => wire().decideReview.execute({ id: text(form, "review"), removeFor: text(form, "removeFor") || null }), "Saved.");
}

export async function importAction(_: ActionState, form: FormData) {
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { ok: false, message: "Choose a CSV file first." };
  if (file.size > 1_000_000) return { ok: false, message: "That file is too big. Keep it under 1 MB." };
  const csv = await file.text();
  return run(() => wire().importContractors.execute({ csv }), "Imported. Businesses already on the list were left as they were.");
}

export async function saveContractorAction(_: ActionState, form: FormData): Promise<ActionState> {
  const result = await run(
    () =>
      wire().saveContractor.execute({
        id: text(form, "id") || null,
        details: {
          name: text(form, "name"), kind: text(form, "kind"), islands: texts(form, "islands"), services: texts(form, "services"),
          licenseNumber: text(form, "licenseNumber"), licenseClass: text(form, "licenseClass"), licenseCheckedOn: text(form, "licenseCheckedOn"),
          phone: text(form, "phone"), website: text(form, "website"), about: text(form, "about"), leadEmail: text(form, "leadEmail"),
          hidden: form.get("hidden") === "yes", privateNote: text(form, "privateNote"),
        },
      }),
    "Saved.",
  );
  if (result?.ok) redirect("/desk/contractors");
  return result;
}
