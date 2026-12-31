export type Guide = { slug: string; title: string; short: string; description: string };

/** The guides, in the order a homeowner needs them. */
export const GUIDES = [
  { slug: "deadline", short: "The 2050 deadline", title: "The 2050 cesspool deadline in Hawaii, and what can bring it forward", description: "Every cesspool in Hawaii must be replaced before January 1, 2050. Some houses have to act sooner. Here is what the law says and what it does not." },
  { slug: "cost", short: "What it costs", title: "What a cesspool conversion costs in Hawaii", description: "Most conversions run from $32,000 to $70,000. See what the money pays for, what pushes the price up, and how to compare quotes." },
  { slug: "loans-and-grants", short: "Loans and grants", title: "Cesspool loans and grants in Hawaii", description: "The state loan program opened in November 2026 with subsidies up to $20,000. See who can apply, what each county offers, and what has closed." },
  { slug: "how-it-works", short: "The work, step by step", title: "How a cesspool conversion works, step by step", description: "Who to hire first, what the state reviews, how long each stage takes, and the letter you need at the end." },
  { slug: "do-i-have-a-cesspool", short: "Do I have a cesspool?", title: "How to tell if your house has a cesspool", description: "Check your sewer bill, your records and your yard, find your priority level, and know what to ask when buying a house." },
] as const satisfies readonly Guide[];

export const guide = (slug: (typeof GUIDES)[number]["slug"]) => GUIDES.find((g) => g.slug === slug) ?? GUIDES[0];
