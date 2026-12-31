export const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
export const moneyRange = (r: { low: number; high: number }) => (r.low === r.high ? money(r.low) : `${money(r.low)} to ${money(r.high)}`);
export const percent = (n: number) => `${Math.round(n * 100)}%`;
export const day = (iso: string, style: "long" | "short" = "long") =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month: style, day: "numeric" });
