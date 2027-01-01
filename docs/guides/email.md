# Email with Resend

Sign-in codes go out by email through [Resend](https://resend.com). The free plan is enough to start. Until you add a key, codes print in the terminal under `bun run dev`, so you can skip this guide while you build.

## Set it up

1. Make a Resend account and [add your domain](https://resend.com/domains). Resend shows you DNS records to add. Once they check out, the domain is verified. A subdomain such as `mail.yourdomain.com` keeps your main domain's sending reputation separate.
2. [Create an API key](https://resend.com/api-keys) with sending access.
3. In `.dev.vars`, set:
   ```
   RESEND_API_KEY=re_...
   MAIL_FROM=Your App <hello@yourdomain.com>
   ```
   `MAIL_FROM` must use the domain you verified. Replies go to that address, so use one you read.
4. Restart `bun run dev` and sign in again. The code now arrives by email.

## Homeowner requests

Requests go to a [Google Sheet](leads-sheet.md). Set `LEADS_TO` as well if you want an email about each one. `LEADS_TO` is also the only address that can sign in on the live site. Homeowners get a confirmation from `MAIL_FROM` that invites them to reply, so that inbox must be read.

## How it behaves

- The sign-in screen says "Code sent" only when Resend accepts the email. If Resend refuses it (a bad key or an unverified domain), the screen shows an error and the reason goes to the terminal.
- A code works for 5 minutes and allows 5 tries.
- Someone can ask for a new code after 30 seconds.
- In production, codes never print to the logs. Email sign-in there needs `RESEND_API_KEY`.

## In production

```bash
bunx wrangler secret put RESEND_API_KEY --name <your-app-name>
bunx wrangler secret put MAIL_FROM --name <your-app-name>
bunx wrangler secret put LEADS_TO --name <your-app-name>
```

## Change the email

The sign-in email's text and HTML are in `signInCodeMail` in `src/core/auth/sign-in-code.ts`. The Resend call is in `src/adapters/email/resend-mailer.ts`. To send other emails, call the same `Mailer` port from a command.
