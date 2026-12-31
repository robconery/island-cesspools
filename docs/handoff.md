# Project handoff

**Step:** sprint 1 is done and on `main`. It is approved to go live at islandcesspool.info but not deployed.
**Checks:** typecheck, lint, architecture, tests and the production build pass. The full flow was walked in a browser at iPhone size.
**Next:** deploy with `docs/guides/deploy.md` (needs Cloudflare and Resend access and `LEADS_SHEET_URL`), then test the address lookup and a real lead email on the live site, then sprint 2. No contractor names on the site (D-011).
**Before launch:** set `BETTER_AUTH_URL` to `https://islandcesspool.info`, plus `RESEND_API_KEY`, `MAIL_FROM` (an inbox someone reads) and `LEADS_SHEET_URL` (`docs/guides/leads-sheet.md`). `LEADS_TO` is optional for requests, but the contractor desk needs it. Recheck `docs/facts.md`. Run the `harden` skill.
**Open questions:** end of `docs/spec.md`.
