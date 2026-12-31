import { hawaiiDay } from "../plan/model";
import type { Clock } from "../shared/ports";
import { type ContractorInput, InvalidContractor, newContractor } from "./model";
import type { ContractorLookup, ContractorWriter } from "./ports";

/** Adds a contractor, or saves changes to one. Returns its id. */
export class SaveContractor {
  constructor(private readonly d: { contractors: ContractorWriter; lookup: ContractorLookup; clock: Clock }) {}

  async execute(input: { id: string | null; details: ContractorInput }): Promise<string> {
    const contractor = newContractor(input.id, input.details, hawaiiDay(this.d.clock.now()));
    const existing = await this.d.lookup.withId(contractor.id);
    if (!input.id && existing) throw new InvalidContractor("A business with this name is already on the list.");
    if (input.id && !existing) throw new InvalidContractor("This business is no longer on the list.");
    await this.d.contractors.put(contractor);
    return contractor.id;
  }
}
