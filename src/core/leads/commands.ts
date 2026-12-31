import { fromParams } from "../plan/model";
import type { Clock, IdGen, Logger, Mailer } from "../shared/ports";
import { homeownerMail, type LeadInput, MAX_PER_DAY, newLead, ownerMail, TooManyRequests } from "./model";
import type { LeadCount, LeadWriter } from "./ports";

/**
 * Saves a homeowner's request, emails it to the site's owner and confirms to the
 * homeowner. The request is saved first, so an email problem never loses it.
 */
export class RequestContractor {
  constructor(
    private readonly d: {
      leads: LeadWriter;
      count: LeadCount;
      mailer: Mailer;
      ids: IdGen;
      clock: Clock;
      log: Logger;
      /** Where new requests go. Undefined until LEADS_TO is set. */
      ownerEmail: string | undefined;
      siteUrl: string;
      appName: string;
    },
  ) {}

  async execute(input: LeadInput): Promise<string> {
    const now = this.d.clock.now();
    const plan = input.plan && fromParams(Object.fromEntries(new URLSearchParams(input.plan))) ? input.plan : null;
    const lead = newLead(this.d.ids.next(), now, { ...input, plan });
    const dayAgo = new Date(now.getTime() - 86_400_000);
    if ((await this.d.count.since(lead.email, dayAgo)) >= MAX_PER_DAY) throw new TooManyRequests();

    await this.d.leads.add(lead);

    if (!this.d.ownerEmail) this.d.log.error("LEADS_TO is not set, so a request was saved but not emailed", { leadId: lead.id });
    else if (!(await this.d.mailer.send(ownerMail(lead, this.d.ownerEmail, this.d.siteUrl)))) this.d.log.error("A request was saved but could not be emailed", { leadId: lead.id });
    if (!(await this.d.mailer.send(homeownerMail(lead, this.d.siteUrl, this.d.appName)))) this.d.log.warn("A homeowner's confirmation could not be sent", { leadId: lead.id });
    return lead.id;
  }
}
