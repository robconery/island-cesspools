import { env } from "cloudflare:workers";
import { maySignIn } from "../core/auth/model";

/** The secrets and bindings from cloudflare.config.ts. Blank strings count as missing. */
type AppEnv = {
  DB: D1Database;
  FILES: R2Bucket;
  VISITOR_LIMIT?: RateLimit;
  APP_NAME?: string;
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  RESEND_API_KEY?: string;
  MAIL_FROM?: string;
  LEADS_TO?: string;
  LEADS_SHEET_URL?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  STRIPE_PRICE_PRO?: string;
};

export const appEnv = env as unknown as AppEnv;

/** The value of a secret, or undefined when it is missing or blank. */
export function secret(name: Exclude<keyof AppEnv, "DB" | "FILES" | "VISITOR_LIMIT">): string | undefined {
  const v = appEnv[name]?.trim();
  return v ? v : undefined;
}

export const appName = () => secret("APP_NAME") ?? "Island Cesspools";

/** Where the site lives, without a trailing slash. Set by BETTER_AUTH_URL. */
export const siteUrl = () => (secret("BETTER_AUTH_URL") ?? "http://localhost:5173").replace(/\/+$/, "");

/** True only under `bun run dev`. A production build can never turn on dev-only behaviour. */
export const isDev = () => import.meta.env.DEV === true;

/** Whether this address may sign in: only LEADS_TO, or anyone on a dev server that has none set. */
export const signInAllowed = (email: string) => maySignIn(email, { ownerEmail: secret("LEADS_TO"), dev: isDev() });
