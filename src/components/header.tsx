import Link from "next/link";
import { wire } from "@/wiring";

/** The site's mark: a sun over two waves. */
export function Mark() {
  return (
    <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
      <circle cx="16" cy="16" r="16" fill="#d8efec" />
      <circle cx="16" cy="13" r="6" fill="#f8dc92" />
      <path d="M1.4 18.5c4-3 7-3 10.5 0s7 3 10 0 5.5-2.6 8.7-.5A16 16 0 0 1 1.4 18.500Z" fill="#5fb5b3" />
      <path d="M4.2 24.500c3.5-2.5 6-2.5 9 0s6 2.5 9 0c1.9-1.5 3.6-1.9 5.7-1.200A16 16 0 0 1 4.2 24.500Z" fill="#0b6470" />
    </svg>
  );
}

export function Header() {
  return (
    <header className="no-print bg-paper pt-[env(safe-area-inset-top)]">
      <div className="wrap flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex min-h-11 items-center gap-2.5 font-display text-lg font-semibold tracking-tight">
          <Mark />
          {wire().appName}
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 text-base font-semibold">
          <Link href="/guides" className="flex min-h-11 items-center rounded-full px-4 hover:bg-sunk">
            Guides
          </Link>
          <Link href="/plan" className="btn-primary max-sm:hidden">
            Make my plan
          </Link>
        </nav>
      </div>
    </header>
  );
}
