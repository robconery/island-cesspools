import type { Metadata } from "next";
import { ISLANDS } from "@/core/plan/model";
import { PlanSteps } from "./plan-steps";

export const metadata: Metadata = {
  title: "Hawaii cesspool cost calculator and plan",
  description: "Answer ten quick questions to get a cost range, the state loans you may qualify for and a schedule for replacing your cesspool. Free, with no email needed.",
  alternates: { canonical: "/plan" },
};

export default async function PlanPage({ searchParams }: { searchParams: Promise<{ island?: string }> }) {
  const { island } = await searchParams;
  return (
    <main id="main" className="flex flex-1 flex-col">
      <PlanSteps initialIsland={ISLANDS.find((i) => i.id === island)?.id ?? null} />
    </main>
  );
}
