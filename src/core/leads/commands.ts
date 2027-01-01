import { fromParams, toParams } from "../plan/model";
import type { Clock, IdGen, Logger, Mailer } from "../shared/ports";
import { homeownerMail, type Lead, type LeadInput, MAX_MAILED_PER_DAY, MAX_PER_DAY, newLead, ownerMail, pausedMail, sheetRow, TooManyRequests } from "./model";
import type { LeadCount, LeadSheet, LeadWriter } from "./ports";

/**
 * Saves a homeowner's request, adds it to the owner's spreadsheet, emails the owner
 * if an address is set and confirms to the homeowner. The request is saved first, so
 * a Google or email problem never loses it.
 */
export class RequestContractor {
  constructor(
    private readonly d: {
      leads: LeadWriter;
      count: LeadCount;
      /** Null until LEADS_SHEET_URL is set. */
      sheet: LeadSheet | null;
      mailer: Mailer;
      ids: IdGen;
      clock: Clock;
      log: Logger;
      /** Gets an email about each request. Undefined when LEADS_TO is not set. */
      ownerEmail: string | undefined;
      siteUrl: string;
      appName: string;
    },
  ) {}

  async execute(input: LeadInput): Promise<string> {
    const now = this.d.clock.now();
    // Rebuilt from the answers, never passed on as it came: the link goes into an email.
    const answers = input.plan ? fromParams(Object.fromEntries(new URLSearchParams(input.plan))) : null;
    const plan = answers ? toParams(answers) : null;
    const lead = newLead(this.d.ids.next(), now, { ...input, plan });
    const dayAgo = new Date(now.getTime() - 86_400_000);
    if ((await this.d.count.since(lead.email, dayAgo)) >= MAX_PER_DAY) throw new TooManyRequests();
    const today = await this.d.count.fromEveryoneSince(dayAgo);

    await this.d.leads.add(lead);

    if (!this.d.sheet && !this.d.ownerEmail) this.d.log.error("Neither LEADS_SHEET_URL nor LEADS_TO is set, so nobody was told about a request", { leadId: lead.id });
    const mails = today < MAX_MAILED_PER_DAY ? [this.tellOwner(lead), this.confirm(lead)] : [this.pause(today)];
    await Promise.all([...mails, this.addToSheet(lead)]);
    return lead.id;
  }

  private async tellOwner(lead: Lead): Promise<void> {
    if (!this.d.ownerEmail) return;
    if (!(await this.d.mailer.send(ownerMail(lead, this.d.ownerEmail, this.d.siteUrl)))) this.d.log.error("A request was saved but could not be emailed", { leadId: lead.id });
  }

  /** One email when the limit is reached, then none until the day's count drops. */
  private async pause(today: number): Promise<void> {
    this.d.log.warn("Too many requests in a day, so no email was sent about this one", { today });
    if (today === MAX_MAILED_PER_DAY && this.d.ownerEmail) await this.d.mailer.send(pausedMail(this.d.ownerEmail, this.d.siteUrl));
  }

  private async addToSheet(lead: Lead): Promise<void> {
    if (!this.d.sheet) return;
    if (!(await this.d.sheet.add(sheetRow(lead, this.d.siteUrl)))) this.d.log.error("A request was saved but not added to the Google Sheet", { leadId: lead.id });
  }

  private async confirm(lead: Lead): Promise<void> {
    if (!(await this.d.mailer.send(homeownerMail(lead, this.d.siteUrl, this.d.appName)))) this.d.log.warn("A homeowner's confirmation could not be sent", { leadId: lead.id });
  }
}
