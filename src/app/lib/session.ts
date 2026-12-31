import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { wire } from "@/wiring";

/** The signed-in user, or null. Cached for one request. */
export const getUser = cache(async () => {
  return wire().currentUser(await headers());
});

/** The signed-in user. Visitors are sent to the sign-in page. */
export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/sign-in");
  return user;
}

/** True for the person who runs the site: signed in with the verified LEADS_TO address. */
export function isOwner(user: { email: string; emailVerified: boolean }): boolean {
  const { ownerEmail } = wire();
  return Boolean(ownerEmail) && user.emailVerified && user.email.toLowerCase() === ownerEmail;
}

/** Guards every page and action of the desk. Anyone else is told the page doesn't exist. */
export async function requireOwner() {
  const user = await requireUser();
  if (!isOwner(user)) notFound();
  return user;
}

/** The site's own address, for links that leave and come back (Stripe, email). */
export async function origin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:5173";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
