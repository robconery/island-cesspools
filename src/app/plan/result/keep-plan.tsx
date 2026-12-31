"use client";

import Link from "next/link";
import { useState } from "react";

/** Add to calendar, share, print and change. */
export function KeepPlan({ url, calendarHref }: { url: string; calendarHref: string }) {
  const [note, setNote] = useState("");

  async function share() {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Our cesspool plan", url });
      } catch {
        // They closed the share sheet.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setNote("Link copied. Anyone with it can see this plan.");
    } catch {
      setNote(`Copy this link: ${url}`);
    }
  }

  return (
    <div className="no-print mt-8">
      <div className="flex flex-wrap gap-3">
        <a href={calendarHref} className="btn-primary w-full sm:w-auto">Add the dates to my calendar</a>
        <button type="button" onClick={share} className="btn-secondary flex-1 sm:flex-none">Share</button>
        <button type="button" onClick={() => window.print()} className="btn-secondary flex-1 sm:flex-none">Print</button>
        <Link href="/plan" className="link flex min-h-12 items-center px-2 max-sm:w-full max-sm:justify-center">Start again</Link>
      </div>
      <p role="status" className="mt-3 text-base break-words empty:hidden">{note}</p>
    </div>
  );
}
