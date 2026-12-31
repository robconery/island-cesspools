import type { Metadata } from "next";
import Link from "next/link";
import { GUIDES } from "./list";

export const metadata: Metadata = {
  title: "Hawaii cesspool guides",
  description: "Plain guides to the 2050 deadline, costs, loans, grants and the work of replacing a cesspool in Hawaii, with every source shown.",
  alternates: { canonical: "/guides" },
};

export default function GuidesPage() {
  return (
    <main id="main" className="wrap flex-1 py-12 sm:py-20">
      <h1 className="display">Cesspool guides</h1>
      <p className="mt-5 max-w-2xl text-lg text-ink-2 sm:text-xl">What the law says, what the work costs and who can help pay for it.</p>
      <ul className="mt-10">
        {GUIDES.map((g) => (
          <li key={g.slug} className="border-b border-line first:border-t">
            <Link href={`/guides/${g.slug}`} className="group block py-7">
              <h2 className="subtitle group-hover:text-accent sm:text-2xl">{g.title}</h2>
              <p className="mt-2 max-w-2xl text-ink-2">{g.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
