import type { Metadata } from "next";
import Link from "next/link";
import { LeadForm } from "@/components/lead-form";

export const metadata: Metadata = {
  title: "Find a cesspool contractor or engineer in Hawaii",
  description: "Tell us your island, what you need and when. We look for a licensed contractor or wastewater engineer and ask before sharing your details.",
  alternates: { canonical: "/request" },
};

export default function RequestPage() {
  return (
    <main id="main" className="flex-1 bg-coral-soft">
      <div className="wrap grid gap-10 py-12 sm:py-20 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
        <div>
          <h1 className="title">Find a cesspool contractor or engineer</h1>
          <p className="mt-4 text-lg text-ink-2">Tell us what you need. We&apos;ll look for someone licensed who works on your island, and email you before we share your details. If we don&apos;t have anyone there yet, we&apos;ll say so.</p>
          <p className="mt-4 text-lg text-ink-2">Not sure what to ask for? <Link href="/plan" className="link">Make a plan first</Link></p>
        </div>
        <LeadForm />
      </div>
    </main>
  );
}
