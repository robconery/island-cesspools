"use server";

import { revalidatePath } from "next/cache";
import type { ActionState } from "@/components/action-form";
import { MatchNotFound } from "@/core/matching/model";
import { InvalidReview } from "@/core/reviews/model";
import { wire } from "@/wiring";

const text = (form: FormData, k: string) => {
  const v = form.get(k);
  return typeof v === "string" ? v : "";
};
const failed = (err: unknown, message: string): ActionState => {
  if (err instanceof MatchNotFound || err instanceof InvalidReview) return { ok: false, message: err.message };
  wire().log.error("A match page action failed", { error: err instanceof Error ? err.name : "unknown" });
  return { ok: false, message };
};

export async function chooseAction(_: ActionState, form: FormData): Promise<ActionState> {
  const token = text(form, "token");
  try {
    await wire().chooseBusiness.execute({ token, contractorId: text(form, "contractor") });
  } catch (err) {
    return failed(err, "We couldn't make the introduction just now. Please try again in a minute.");
  }
  revalidatePath(`/match/${token}`);
  return { ok: true, message: "Done. They have your details and will be in touch." };
}

export async function reviewAction(_: ActionState, form: FormData): Promise<ActionState> {
  const token = text(form, "token");
  try {
    await wire().leaveReview.execute({ token, contractorId: text(form, "contractor"), rating: Number(text(form, "rating")), text: text(form, "text"), name: text(form, "name") });
  } catch (err) {
    return failed(err, "We couldn't save your review just now. Please try again in a minute.");
  }
  revalidatePath(`/match/${token}`);
  return { ok: true, message: "Mahalo. Your review is in." };
}
