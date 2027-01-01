"use server";

import { z } from "zod";
import type { LookupResult } from "@/core/lookup/queries";
import { ISLANDS } from "@/core/plan/model";
import { wire } from "@/wiring";
import { tooFast } from "../lib/session";

const Input = z.object({ address: z.string().trim().min(3).max(200), island: z.enum(ISLANDS.map((i) => i.id)) });

/** Mapped cesspools near an address or parcel number. Nothing is stored or logged. */
export async function lookUpAddress(address: string, island: string): Promise<LookupResult> {
  const input = Input.safeParse({ address, island });
  if (!input.success) return { status: "not-found" };
  if (await tooFast("lookup")) return { status: "unavailable" };
  return wire().cesspoolLookup.near(input.data.address, input.data.island);
}
