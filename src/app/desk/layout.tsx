import type { Metadata } from "next";
import { requireOwner } from "../lib/session";
import { DeskNav } from "./nav";

export const metadata: Metadata = { title: "Desk", robots: { index: false, follow: false } };

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  await requireOwner();
  return (
    <main id="main" className="flex-1">
      <DeskNav />
      <div className="wrap py-8 sm:py-12">{children}</div>
    </main>
  );
}
