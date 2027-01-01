import type { Mail, Mailer } from "../../core/shared/ports";

const API = "https://api.resend.com/emails";

/**
 * Sends through Resend's HTTP API (https://resend.com/docs/api-reference/emails/send-email).
 * Resolves true only on a 2xx answer, so callers can tell the person the truth.
 */
export class ResendMailer implements Mailer {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
    // Wrapped because Workers refuses a bare `fetch` called as a method.
    private readonly fetcher: typeof fetch = (input, init) => fetch(input, init),
  ) {}

  async send(mail: Mail): Promise<boolean> {
    try {
      const res = await this.fetcher(API, {
        method: "POST",
        headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: this.from, to: mail.to, subject: mail.subject, html: mail.html, text: mail.text }),
        signal: AbortSignal.timeout(10_000),
      });
      // Resend's message can repeat the address, so only its error name is logged.
      if (!res.ok) console.error(`[mail] Resend answered ${res.status}: ${await errorName(res)}`);
      return res.ok;
    } catch (err) {
      console.error("[mail] Resend could not be reached", err);
      return false;
    }
  }
}

/**
 * Stands in when RESEND_API_KEY is blank. Under `bun run dev` it prints the email,
 * code included, to the terminal and counts it as sent. In production it sends
 * nothing and says so, so a missing key never looks like a delivered email.
 */
export class ConsoleMailer implements Mailer {
  constructor(private readonly dev: boolean) {}

  async send(mail: Mail): Promise<boolean> {
    if (!this.dev) {
      console.error(`[mail] RESEND_API_KEY is not set; "${mail.subject}" was not sent.`);
      return false;
    }
    console.log(`\n[mail] (dev, not sent) To: ${mail.to}\n[mail] ${mail.subject}\n${mail.text}\n`);
    return true;
  }
}

async function errorName(res: Response): Promise<string> {
  const body: unknown = await res.json().catch(() => null);
  return typeof body === "object" && body !== null && "name" in body && typeof body.name === "string" ? body.name : "no reason given";
}
