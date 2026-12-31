import { waitUntil } from "cloudflare:workers";
import { drizzle } from "drizzle-orm/d1";
import { ClaudeRequestReader, NoRequestReader } from "./adapters/ai/claude-request-reader";
import { createAuth, oauthProviders } from "./adapters/auth/auth";
import { D1BillingSummary, D1SubscriptionLookup, D1SubscriptionWriter } from "./adapters/d1/billing";
import { D1CodeThrottle, D1Users } from "./adapters/d1/users";
import { D1ContractorDesk, D1ContractorLookup, D1ContractorWriter } from "./adapters/d1/contractors";
import { D1LeadCount, D1LeadWriter } from "./adapters/d1/leads";
import { D1MatchCandidates, D1MatchLookup, D1MatchPage, D1MatchWriter, D1RequestDesk } from "./adapters/d1/matches";
import { D1ReviewDesk, D1ReviewLookup, D1ReviewWriter } from "./adapters/d1/reviews";
import { mailer } from "./adapters/email/mailer";
import { appEnv, appName, secret, siteUrl } from "./adapters/env";
import { verifyStripeSignature } from "./adapters/stripe/signature";
import { R2FileWriter, R2PublicFiles } from "./adapters/r2/files";
import { StripeGateway } from "./adapters/stripe/stripe-gateway";
import { StateMapLookup } from "./adapters/geodata/state-map-lookup";
import { ConsoleLogger, RandomIds, SystemClock } from "./adapters/system/system";
import { FREE_PLAN, PLANS } from "./billing/plans";
import { DeleteAccount, RemoveAvatar, RenameUser, SetAvatar } from "./core/account/commands";
import { RequestSignInCode } from "./core/auth/commands";
import { ApplyStripeEvent, OpenBillingPortal, StartCheckout } from "./core/billing/commands";
import { ImportContractors, SaveContractor } from "./core/contractors/commands";
import { RequestContractor } from "./core/leads/commands";
import { AskForReview, ChooseBusiness, SendMatches, SuggestMatches } from "./core/matching/commands";
import { DecideReview, LeaveReview } from "./core/reviews/commands";
import type { CesspoolLookup } from "./core/lookup/queries";

/** Plan id -> Stripe price id, for every plan whose price secret is set. */
function priceIds(): Record<string, string> {
  const ids: Record<string, string> = {};
  for (const plan of PLANS) {
    const id = "priceEnv" in plan ? secret(plan.priceEnv) : undefined;
    if (id) ids[plan.id] = id;
  }
  return ids;
}

/**
 * The composition root: the one place that picks adapters and hands them to the
 * core. Pages, actions and routes call wire() and use what it returns. Nothing
 * under src/app imports an adapter itself (`bun run arch` checks it).
 */
export function wire() {
  const db = drizzle(appEnv.DB);
  const stripeKey = secret("STRIPE_SECRET_KEY");
  const gateway = stripeKey ? new StripeGateway(stripeKey) : null;
  const lookup = new D1SubscriptionLookup(db);
  const subscriptions = new D1SubscriptionWriter(db);
  const users = new D1Users(db);
  const prices = priceIds();
  const log = new ConsoleLogger();
  const files = new R2FileWriter(appEnv.FILES);
  const aiKey = secret("ANTHROPIC_API_KEY");
  const matchLookup = new D1MatchLookup(db);
  const matches = new D1MatchWriter(db);
  const reviews = new D1ReviewWriter(db);
  const site = { siteUrl: siteUrl(), appName: appName() };
  // Better Auth is built the first time something asks for it, so pages that only
  // need the app's name don't pay for it.
  let built: ReturnType<typeof createAuth> | undefined;
  const auth = () => (built ??= createAuth());

  return {
    appName: appName(),
    siteUrl: siteUrl(),
    now: () => new SystemClock().now(),
    log,

    // Homeowners
    cesspoolLookup: new StateMapLookup() as CesspoolLookup,
    requestContractor: new RequestContractor({
      leads: new D1LeadWriter(db),
      count: new D1LeadCount(db),
      mailer: mailer(),
      ids: new RandomIds(),
      clock: new SystemClock(),
      log,
      ownerEmail: secret("LEADS_TO"),
      siteUrl: siteUrl(),
      appName: appName(),
    }),

    // Matching. Everything here is private: the owner's desk, or a homeowner's own link.
    /** Runs after the response has gone, so nobody waits for the AI. */
    later: (work: Promise<unknown>) => waitUntil(work),
    /** The one address that may open the desk. */
    ownerEmail: secret("LEADS_TO")?.toLowerCase(),
    suggestMatches: new SuggestMatches({ reader: aiKey ? new ClaudeRequestReader(aiKey, log) : new NoRequestReader(), candidates: new D1MatchCandidates(db), lookup: matchLookup, matches, clock: new SystemClock() }),
    sendMatches: new SendMatches({ ...site, lookup: matchLookup, matches, mailer: mailer(), ids: new RandomIds(), clock: new SystemClock() }),
    chooseBusiness: new ChooseBusiness({ lookup: matchLookup, matches, mailer: mailer(), clock: new SystemClock(), log, ownerEmail: secret("LEADS_TO"), siteUrl: siteUrl() }),
    askForReview: new AskForReview({ ...site, lookup: matchLookup, mailer: mailer() }),
    leaveReview: new LeaveReview({ matches: matchLookup, lookup: new D1ReviewLookup(db), reviews, ids: new RandomIds(), clock: new SystemClock() }),
    decideReview: new DecideReview({ reviews }),
    saveContractor: new SaveContractor({ contractors: new D1ContractorWriter(db), lookup: new D1ContractorLookup(db), clock: new SystemClock() }),
    importContractors: new ImportContractors({ contractors: new D1ContractorWriter(db), lookup: new D1ContractorLookup(db), clock: new SystemClock() }),
    matchPage: new D1MatchPage(db),
    requestDesk: new D1RequestDesk(db),
    contractorDesk: new D1ContractorDesk(db),
    reviewDesk: new D1ReviewDesk(db),

    // Sign-in
    oauthProviders: oauthProviders(),
    /** Better Auth's own endpoints: code sign-in, OAuth callbacks, sessions, sign out. */
    authHandler: (request: Request) => auth().handler(request),
    /** Query: the signed-in user for these request headers, or null. */
    currentUser: async (headers: Headers) => (await auth().api.getSession({ headers }))?.user ?? null,
    requestSignInCode: new RequestSignInCode({
      issuer: { issue: (email) => auth().api.createVerificationOTP({ body: { email, type: "sign-in" } }) },
      throttle: new D1CodeThrottle(db),
      mailer: mailer(),
      clock: new SystemClock(),
      appName: appName(),
    }),

    // Billing
    billingReady: gateway !== null && Object.keys(prices).length > 0,
    /** True when the Stripe-Signature header matches the raw body. */
    verifyStripeSignature: (body: string, header: string | null) => verifyStripeSignature(body, header, secret("STRIPE_WEBHOOK_SECRET") ?? ""),
    billingSummary: new D1BillingSummary(db, FREE_PLAN.id),
    startCheckout: new StartCheckout({ lookup, subscriptions, gateway, priceIds: prices }),
    openBillingPortal: new OpenBillingPortal({ lookup, gateway }),
    applyStripeEvent: new ApplyStripeEvent({ lookup, subscriptions, priceIds: prices, freePlan: FREE_PLAN.id, log }),

    // Account
    renameUser: new RenameUser(users),
    setAvatar: new SetAvatar({ files, users, clock: new SystemClock() }),
    removeAvatar: new RemoveAvatar({ files, users }),
    deleteAccount: new DeleteAccount({ users, subscriptions: lookup, gateway, files }),

    // Files (R2). Everything under public/ is served at /files/<path>.
    publicFiles: new R2PublicFiles(appEnv.FILES),
  };
}
