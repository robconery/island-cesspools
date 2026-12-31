# Decisions

## D-001 · 2026-12-31 · process
**Status:** accepted
**Decision:** Skip the idea pipeline and go from a short scope to the build.
**Why:** Rob asked for no gauntlet.

## D-002 · 2026-12-31 · scope
**Status:** accepted
**Decision:** Cover all six islands from the start.
**Why:** Rob's choice.

## D-003 · 2026-12-31 · feature
**Status:** accepted
**Decision:** One plan flow holds the calculator, lookup and calendar. No accounts. Answers live in the link.
**Why:** Steve's review. Nothing to sign up for, and a plan can be shared or printed.

## D-004 · 2026-12-31 · feature
**Status:** accepted
**Decision:** Ask whether homes share the cesspool, and treat yes as urgent.
**Why:** EPA counts a house with an ʻohana unit as a large-capacity cesspool, banned since 2005.

## D-005 · 2026-12-31 · data
**Status:** accepted
**Decision:** Save a request before sending any email. The homeowner's email repeats nothing they typed.
**Why:** An email fault never loses a lead, and the form can't be used to send messages to strangers.

## D-006 · 2026-12-31 · feature
**Status:** accepted
**Decision:** Three delights: "you can wait", the family link and the cost of waiting.
**Why:** Product design pass.

## D-007 · 2026-12-31 · spec
**Status:** accepted
**Decision:** Drawn artwork for now, no stock photographs. The starter's sign-in pages stay but are not linked.
**Why:** No Hawaii photographs were available to the build. Sign-in is for the private lead list in sprint 3.

## D-008 · 2026-12-31 · bug
**Status:** accepted
**Decision:** The Resend mailer wraps `fetch` instead of holding it bare.
**Why:** Workers throws "Illegal invocation" otherwise, so no email would send in production. Found by the lookup work.

## D-009 · 2026-12-31 · feature
**Status:** accepted
**Decision:** The address lookup uses the US Census geocoder and the state map. The person confirms their parcel, and can always skip.
**Why:** Both are free and official. The map points can be a neighbor's, and the geocoder misses some addresses.

## D-010 · 2026-12-31 · deploy
**Status:** accepted
**Decision:** The site goes live at islandcesspool.info. Rob approved merging to `main` and deploying.
**Why:** Rob bought the domain and asked for the first site to be pushed.

## D-011 · 2026-12-31 · spec
**Status:** accepted
**Decision:** No contractor names or links on the public site for now. Prices taken from a contractor say so without naming them; `docs/facts.md` keeps the source.
**Why:** Rob does not want contractor names shown yet.

## D-012 · 2026-12-31 · feature
**Status:** accepted
**Decision:** The contractor list, ratings and matches live on a private desk at `/desk`, open only to the verified `LEADS_TO` address. AI suggests, the owner presses send, the homeowner picks who gets their details.
**Why:** Rob wants people emailed back by match and rating, and no contractor names on the site yet. It also keeps the promise to ask before sharing.

## D-013 · 2026-12-31 · data
**Status:** accepted
**Decision:** Ratings come from homeowners we introduced, one review each. Google ratings are a link to look up, not stored.
**Why:** Google's terms restrict keeping its ratings. Reviews tied to an introduction are hard to fake. Federal rules (16 CFR 465.7) bar hiding reviews for being negative.

## D-014 · 2026-12-31 · data
**Status:** accepted
**Decision:** Nobody is offered to a homeowner until the owner records the date they saw the license active. The list is imported by CSV, never committed.
**Why:** HRS 444-9.2 on advertising unlicensed contractors, and this repository is public.

## D-015 · 2026-12-31 · architecture
**Status:** accepted
**Decision:** Claude Opus 5.6 sorts each request into fixed choices plus one line for the owner. It writes nothing a homeowner sees.
**Why:** A note typed into the form can't steer an email. The model needs 30-day retention, which the privacy page says.
