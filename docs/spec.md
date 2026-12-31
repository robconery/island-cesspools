# Spec: Hawaii cesspool conversion reference and referral site

The readable scope, with research and Steve's review: https://claude.ai/artifact/FD8xu9cDzkSULQA8BKvXFS. Numbers and sources: `docs/facts.md`.

**Problem.** Homeowners must replace every cesspool in Hawaii before January 1, 2050. The rules, costs and loans are spread over many agency pages.
**For.** Homeowners on all six islands (free). Licensed contractors and engineers (they pay for introductions).
**Goal.** A request with name, email, need and timeline in Rob's Google Sheet. People find the site through Google.

## Not building
Homeowner accounts, contractor dashboard, lead auctions, reviews, chatbot, native app.

## Features

### Your cesspool plan (`/plan`, `/plan/result`)
Ten questions, one per screen. The answers live in the link, never an address or a name.
- Given complete answers, when the plan opens, then it shows a verdict, a cost range with parts, loan fit, the cost of waiting and dated steps.
- Given a cesspool shared by two homes, then the plan says to act now, because federal law bans it.
- Given a broken plan link, then the person goes back to the first question.
- ✨ Delight: "You can wait" is a real answer. Given nothing urgent, then the plan says so.
- ✨ Delight: a private link for the family. Given Share is pressed, then the phone's share sheet opens with the plan.
- ✨ Delight: the cost of waiting. Given a known income, then the plan compares every loan period.

### Calendar (`/plan/calendar`)
- Given a plan, when the dates are added, then an all-day calendar file opens in Apple, Google or Outlook.

### Requests (`/request`, and at the end of a plan)
- Given a complete request, then it is saved, added to a private Google Sheet, emailed to `LEADS_TO` if that is set, and confirmed to the homeowner.
- Given Google or email is down, then the request is still saved.
- Given no consent, or a fourth request in a day from one address, then it is refused with a plain message.

### Guides (`/guides`)
Each has a short answer, sources and a checked date.

### Address lookup (question 2 of the plan)
Takes a street address or parcel number. Uses the US Census geocoder and the state's map (`src/adapters/geodata/`).
- Given mapped cesspools nearby, then the person picks theirs and the plan uses its area's priority.
- Given nothing mapped, no such address, or a service that is down, then the plan says which and carries on.
- Given Lanai, then the plan explains that no public map covers it.

## Money
Leads are sold by hand, one or two licensed businesses per island, three free and then a flat price ($100 to test, unproven). Paid contractors never affect guides or estimates.

## Data
Requests: name, email, optional phone, island, need, timeline, notes, plan answers. Kept until deleted on request.

## Success, first 90 days after launch
25 real requests, three businesses taking leads, one paid invoice.

## Open questions (Rob)
1. Who reads replies to the confirmation email? (Requests go to the Google Sheet. The domain is islandcesspool.info.)
2. Which contractors or engineers can take the first leads on each island?
3. Can someone share recent quotes to check the cost ranges?
4. A lawyer's view on HRS 444-9.2 before the first sale.
