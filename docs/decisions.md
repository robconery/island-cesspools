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

## D-016 · 2026-12-31 · feature
**Status:** accepted
**Decision:** Each request is also added to a private Google Sheet, through an Apps Script web app on the sheet. The site keeps its own form and the database stays the main copy. The form gains "Info and a contractor list".
**Why:** Rob wants requests in Google Sheets. The script needs no Google Cloud account or key. The daily limit and the contractor desk read the database. D-012 to D-015 are on the contractor branch.

## D-017 · 2027-01-01 · security
**Status:** accepted
**Decision:** Only the `LEADS_TO` address can sign in. One visitor can send 10 form, lookup or sign-in tries a minute. After 50 requests in 24 hours the site saves new ones but stops emailing about them, and tells the owner once.
**Why:** Anyone could make an account on the live site, and a robot could use the request form to email strangers from our domain. The limits store no visitor addresses.

## D-018 · 2027-01-01 · security
**Status:** accepted
**Decision:** A plan link is rebuilt from its answers before it is saved or emailed. Every page sends security headers, and www.islandcesspool.info redirects to the main address.
**Why:** Text hidden in a plan link reached the homeowner's email. Found in the security review, which one reviewer did in place of the four councils to keep the process light.
