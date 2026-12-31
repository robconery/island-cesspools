# Project handoff

**Step:** sprint 1 is done and on `main`. It is approved to go live at islandcesspool.info but not deployed.
**Checks:** typecheck, lint, architecture, tests and the production build pass. The full flow was walked in a browser at iPhone size.
**Next:** deploy with `docs/guides/deploy.md` (needs Cloudflare and Resend access and the leads inbox), then test the address lookup and a real lead email on the live site, then sprint 2. No contractor names on the site (D-011).
**Contractor matching:** built on `claude/project-thread-dsrq3j`, not on `main`. It adds migration 0002, `ANTHROPIC_API_KEY` (optional) and the desk at `/desk`. Next: check licenses, import the list, try one real AI reading.
**Before launch:** set `BETTER_AUTH_URL` to `https://islandcesspool.info`, plus `RESEND_API_KEY`, `MAIL_FROM` (an inbox someone reads) and `LEADS_TO`. Recheck `docs/facts.md`. Run the `harden` skill.
**Open questions:** end of `docs/spec.md`.
