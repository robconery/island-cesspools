# Security

## Reporting a problem

Please don't open a public issue for a security problem. Email hello@islandcesspool.info with what you found, how to reproduce it, and what someone could do with it.

## What counts

Anything that could let someone read or delete a homeowner's request, sign in as the site's owner, send email through the site, or get secrets out of it. Some examples:

- Bypassing email-code sign-in or its rate limits
- Forging or replaying Stripe webhooks
- Getting homeowners' names, emails or notes
- Secrets showing up in logs, responses or commits

Problems in the services the site uses (Cloudflare, Stripe, Resend, Better Auth) should go to those projects.
