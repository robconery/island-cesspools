import { bindings, defineConfig, defineWorker } from "cf/config";

// Everything the Worker can reach. Change `name` before your first deploy;
// it becomes the Worker name, and the D1 database and R2 bucket names start with it.
export default defineConfig({
  worker: defineWorker({
    name: "island-cesspools",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-07",
    compatibilityFlags: ["nodejs_compat"],
    domains: ["islandcesspool.info", "www.islandcesspool.info"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({ name: "island-cesspools" }),
      // File storage: uploads and anything you serve from /files. See docs/guides/storage.md.
      FILES: bindings.r2({ name: "island-cesspools-files" }),
      // How often one visitor can send a form or look up an address, per minute.
      VISITOR_LIMIT: bindings.rateLimit({ namespace: "7301", simple: { limit: 10, period: 60 } }),
      APP_NAME: bindings.secret(),
      BETTER_AUTH_SECRET: bindings.secret(),
      BETTER_AUTH_URL: bindings.secret(),
      RESEND_API_KEY: bindings.secret(),
      MAIL_FROM: bindings.secret(),
      LEADS_TO: bindings.secret(),
      LEADS_SHEET_URL: bindings.secret(),
      GITHUB_CLIENT_ID: bindings.secret(),
      GITHUB_CLIENT_SECRET: bindings.secret(),
      GOOGLE_CLIENT_ID: bindings.secret(),
      GOOGLE_CLIENT_SECRET: bindings.secret(),
      STRIPE_SECRET_KEY: bindings.secret(),
      STRIPE_WEBHOOK_SECRET: bindings.secret(),
      STRIPE_PRICE_PRO: bindings.secret(),
    },
  }),
});
