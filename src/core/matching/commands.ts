import { canBeOffered, toListing } from "../contractors/model";
import type { Clock, IdGen, Logger, Mailer } from "../shared/ports";
import { CannotSend, introductionMail, matchesMail, MatchNotFound, plainReading, rankMatches, reviewRequestMail } from "./model";
import type { MatchCandidates, MatchLookup, MatchWriter, RequestReader } from "./ports";

type Site = { siteUrl: string; appName: string };

/** Reads a request and saves who fits, for the owner to look over. Nobody is emailed. */
export class SuggestMatches {
  constructor(private readonly d: { reader: RequestReader; candidates: MatchCandidates; lookup: MatchLookup; matches: MatchWriter; clock: Clock }) {}

  async execute(input: { leadId: string }): Promise<void> {
    const found = await this.d.lookup.forLead(input.leadId);
    if (!found) throw new MatchNotFound();
    const { lead } = found;
    const reading = (await this.d.reader.read({ need: lead.need, timeline: lead.timeline, island: lead.island, notes: lead.notes })) ?? plainReading(lead);
    const already = new Set(found.offers.map((o) => o.contractor.id));
    const picks = rankMatches((await this.d.candidates.on(lead.island)).filter((c) => !already.has(c.id)), reading);
    await this.d.matches.suggest({ leadId: lead.id, contractorIds: picks.map((p) => p.id), summary: reading.summary, at: this.d.clock.now() });
  }
}

/** Emails a homeowner the matches the owner ticked. No business gets the homeowner's details. */
export class SendMatches {
  constructor(private readonly d: Site & { lookup: MatchLookup; matches: MatchWriter; mailer: Mailer; ids: IdGen; clock: Clock }) {}

  async execute(input: { leadId: string; contractorIds: string[] }): Promise<void> {
    const found = await this.d.lookup.forLead(input.leadId);
    if (!found) throw new MatchNotFound();
    const picks = found.offers.filter((o) => input.contractorIds.includes(o.contractor.id) && !o.sentAt).map((o) => o.contractor);
    if (!picks.length) throw new CannotSend("Tick at least one business to send.");
    if (!picks.every(canBeOffered)) throw new CannotSend("Check that business's license with the state before you send it.");
    const token = found.token ?? this.d.ids.next();
    // Emailed before it is marked as sent, so a failed email can simply be sent again.
    const listings = picks.map((p) => ({ ...toListing(p), rating: p.rating }));
    if (!(await this.d.mailer.send(matchesMail(found.lead, listings, token, this.d.siteUrl, this.d.appName)))) throw new CannotSend("The email didn't go out, so nothing was marked as sent. Try again in a minute.");
    await this.d.matches.send({ leadId: found.lead.id, token, contractorIds: picks.map((p) => p.id), at: this.d.clock.now() });
  }
}

/** Introduces a homeowner to one business they picked. This is the only place their details leave the site. */
export class ChooseBusiness {
  constructor(private readonly d: { lookup: MatchLookup; matches: MatchWriter; mailer: Mailer; clock: Clock; log: Logger; ownerEmail: string | undefined; siteUrl: string }) {}

  async execute(input: { token: string; contractorId: string }): Promise<void> {
    const found = await this.d.lookup.forToken(input.token);
    const offer = found?.offers.find((o) => o.contractor.id === input.contractorId && o.sentAt);
    if (!found || !offer) throw new MatchNotFound();
    if (offer.chosenAt) return;
    if (!canBeOffered(offer.contractor)) throw new MatchNotFound();
    await this.d.matches.choose({ leadId: found.lead.id, contractorId: offer.contractor.id, at: this.d.clock.now() });
    const to = [...new Set([offer.contractor.leadEmail, this.d.ownerEmail])].filter((x): x is string => Boolean(x));
    if (!to.length) this.d.log.error("An introduction was saved but there is no address to send it to", { leadId: found.lead.id });
    for (const address of to) {
      if (!(await this.d.mailer.send(introductionMail(found.lead, offer.contractor, address, this.d.siteUrl)))) this.d.log.error("An introduction was saved but could not be emailed", { leadId: found.lead.id });
    }
  }
}

/** Asks a homeowner to review a business they were introduced to. */
export class AskForReview {
  constructor(private readonly d: Site & { lookup: MatchLookup; mailer: Mailer }) {}

  async execute(input: { leadId: string; contractorId: string }): Promise<void> {
    const found = await this.d.lookup.forLead(input.leadId);
    const offer = found?.offers.find((o) => o.contractor.id === input.contractorId && o.chosenAt);
    if (!found?.token || !offer) throw new MatchNotFound();
    if (!(await this.d.mailer.send(reviewRequestMail(found.lead, offer.contractor, found.token, this.d.siteUrl, this.d.appName)))) throw new CannotSend("The email didn't go out. Try again in a minute.");
  }
}
