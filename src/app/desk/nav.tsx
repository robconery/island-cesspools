"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [["/desk", "Requests"], ["/desk/contractors", "Contractors"], ["/desk/reviews", "Reviews"]] as const;

export function DeskNav() {
  const path = usePathname();
  return (
    <nav aria-label="Desk" className="bg-lagoon">
      <ul className="wrap flex gap-6 sm:gap-8">
        {TABS.map(([href, label]) => {
          const here = href === "/desk" ? path === href : path.startsWith(href);
          return <li key={href}><Link href={href} aria-current={here ? "page" : undefined} className="flex min-h-13 items-center border-b-3 border-transparent font-semibold text-ink-2 hover:text-ink aria-[current=page]:border-accent aria-[current=page]:text-ink">{label}</Link></li>;
        })}
      </ul>
    </nav>
  );
}
