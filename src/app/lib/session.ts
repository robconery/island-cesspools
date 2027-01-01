import { headers } from "next/headers";
import { redirect } from "next/navigation";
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

/** The site's own address, for links that leave and come back (Stripe, email). Never read from the request, which a visitor controls. */
export const origin = () => wire().siteUrl;

/** True when this visitor is doing the same thing too often. */
export async function tooFast(action: "request" | "lookup" | "sign-in"): Promise<boolean> {
  // Set by Cloudflare on every request, and missing only on a dev server.
  const visitor = (await headers()).get("cf-connecting-ip");
  return visitor !== null && !(await wire().visitorLimit.allows(action, visitor));
}
