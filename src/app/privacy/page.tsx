import type { Metadata } from "next";
import { wire } from "@/wiring";

export const metadata: Metadata = { title: "Privacy", description: "What we keep when you use this site, who sees it and how to have it deleted.", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <main id="main" className="wrap flex-1 py-12 sm:py-20">
      <h1 className="display">Privacy</h1>
      <div className="prose mt-8 text-lg">
        <p>You can read every guide and make a plan without telling us who you are.</p>
        <h2>When you make a plan</h2>
        <p>Your answers are kept in the link to your plan. Anyone you give that link to can see them, including the income range you picked. We don&apos;t put your name or address in it.</p>
        <p>If you look up an address, we send it to the US Census Bureau to find it on the map, then ask the State of Hawaii&apos;s map which cesspools are nearby. We don&apos;t save or log the address.</p>
        <h2>When you ask for a contractor</h2>
        <p>{wire().appName} keeps your name, email, phone number if you give one, island, need, timeline, notes and plan. We email you before we share them, and we share them with one licensed contractor or engineer at a time. That business may pay us for the introduction. You never do.</p>
        <h2>How to have it deleted</h2>
        <p>Reply to the confirmation email and ask. We will delete your request, and tell any contractor who received it.</p>
        <h2>Services we use</h2>
        <p>The site and its database run on Cloudflare. Our email goes through Resend. When you ask for a contractor, Anthropic&apos;s AI reads your island, need, timeline and notes to help us find who fits. We never send it your name, email or phone number, so please leave those out of the notes. Anthropic may keep what it reads for up to 30 days. We don&apos;t use advertising trackers.</p>
      </div>
    </main>
  );
}
