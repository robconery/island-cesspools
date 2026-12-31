import type { Rating } from "@/core/contractors/model";

/** Five plumeria blossoms, filled as far as the average. The words beside them say the same thing. */
export function RatingLine({ rating, className = "" }: { rating: Rating | null; className?: string }) {
  if (!rating) return <p className={`text-base text-ink-2 ${className}`}>No reviews yet</p>;
  return (
    <p className={`flex flex-wrap items-center gap-x-2.5 text-base ${className}`}>
      <span className="relative inline-flex" aria-hidden>
        <Blossoms fill="#eadfca" />
        <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${(rating.average / 5) * 100}%` }}><Blossoms fill="#e98b73" /></span>
      </span>
      <span className="font-semibold tabular-nums">{rating.average.toFixed(1)}<span className="sr-only"> out of 5</span></span>
      <span className="text-ink-2">{rating.count} {rating.count === 1 ? "review" : "reviews"}</span>
    </p>
  );
}

function Blossoms({ fill }: { fill: string }) {
  return <span className="flex shrink-0 gap-1">{[0, 1, 2, 3, 4].map((n) => <Blossom key={n} fill={fill} />)}</span>;
}

export function Blossom({ fill, className = "size-5" }: { fill: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden>
      {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="12" cy="6.4" rx="4" ry="5.6" fill={fill} transform={`rotate(${r} 12 12)`} />)}
      <circle cx="12" cy="12" r="2" fill="#f8dc92" />
    </svg>
  );
}
