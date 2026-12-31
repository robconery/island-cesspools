import { ISLANDS, type IslandId } from "../plan/model";

export const KINDS = [
  { id: "contractor", label: "Contractor", many: "Contractors" },
  { id: "engineer", label: "Engineer", many: "Engineers" },
] as const;
export type Kind = (typeof KINDS)[number]["id"];

export const SERVICES = [
  { id: "septic", label: "Septic tank and leach field" },
  { id: "aerobic", label: "Aerobic treatment unit" },
  { id: "sewer", label: "Sewer connection" },
  { id: "closure", label: "Closing the old cesspool" },
  { id: "pumping", label: "Pumping and repairs" },
  { id: "design", label: "Design and state approval" },
] as const;
export type ServiceId = (typeof SERVICES)[number]["id"];
export const serviceLabel = (id: ServiceId) => SERVICES.find((s) => s.id === id)?.label ?? id;

/** The only license classes the Department of Health accepts for this work. Engineers are licensed as PE. */
export const CONTRACTOR_CLASSES = ["A", "C-9", "C-37", "C-37a", "C-43"] as const;
export const LICENSE_CLASSES = [...CONTRACTOR_CLASSES, "PE"] as const;
export type LicenseClass = (typeof LICENSE_CLASSES)[number];

export type Contractor = {
  id: string;
  name: string;
  kind: Kind;
  islands: IslandId[];
  services: ServiceId[];
  licenseNumber: string | null;
  licenseClass: LicenseClass | null;
  /** The day a person saw this license active on the state's search. Null means nobody has checked. */
  licenseCheckedOn: string | null;
  phone: string | null;
  website: string | null;
  about: string | null;
  /** Where introductions go. Null sends them to the site's owner instead. */
  leadEmail: string | null;
  /** Taken out of matching by hand. */
  hidden: boolean;
  /** For the owner only: where the details came from and what still needs checking. */
  privateNote: string | null;
};

/** What a homeowner may see about a business they are matched with. */
export type Listing = Omit<Contractor, "leadEmail" | "privateNote" | "hidden">;
export type Rating = { average: number; count: number };
export type RatedListing = Listing & { rating: Rating | null };

/** Hawaii bars advertising an unlicensed contractor (HRS 444-9.2), so nobody is offered to a homeowner until a person has checked their license. */
export function canBeOffered(c: Pick<Contractor, "licenseNumber" | "licenseClass" | "licenseCheckedOn" | "hidden" | "kind">): boolean {
  if (c.hidden || !c.licenseNumber || !c.licenseClass || !c.licenseCheckedOn) return false;
  return (c.kind === "engineer") === (c.licenseClass === "PE");
}

export function toListing(c: Contractor): Listing {
  const { id, name, kind, islands, services, licenseNumber, licenseClass, licenseCheckedOn, phone, website, about } = c;
  return { id, name, kind, islands, services, licenseNumber, licenseClass, licenseCheckedOn, phone, website, about };
}

const PRIOR_MEAN = 3.5;
const PRIOR_WEIGHT = 4;
/** A rating to sort by. A few reviews count for less than many, so one five-star review can't beat twenty good ones. */
export const ratingScore = (r: Rating | null) => (PRIOR_MEAN * PRIOR_WEIGHT + (r ? r.average * r.count : 0)) / (PRIOR_WEIGHT + (r?.count ?? 0));

export type ContractorInput = {
  name: string;
  kind: string;
  islands: string[];
  services: string[];
  licenseNumber: string;
  licenseClass: string;
  licenseCheckedOn: string;
  phone: string;
  website: string;
  about: string;
  leadEmail: string;
  hidden: boolean;
  privateNote: string;
};

/** The details could not be saved. The message is written for the site's owner. */
export class InvalidContractor extends Error {}

const slug = (name: string) => name.normalize("NFD").replace(/[^\w\s-]/g, "").trim().toLowerCase().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 60);

/** Checks what was typed and returns a clean contractor, or throws InvalidContractor. `id` is null for a new one. */
export function newContractor(id: string | null, i: ContractorInput, today: string): Contractor {
  const t = (s: string) => s.trim() || null;
  const name = i.name.replace(/\s+/g, " ").trim();
  const kind = KINDS.find((k) => k.id === i.kind)?.id;
  const islands = ISLANDS.filter((x) => i.islands.includes(x.id)).map((x) => x.id);
  const licenseClass = LICENSE_CLASSES.find((c) => c === i.licenseClass) ?? null;
  const licenseNumber = t(i.licenseNumber);
  const licenseCheckedOn = t(i.licenseCheckedOn);
  const website = t(i.website);
  const leadEmail = t(i.leadEmail)?.toLowerCase() ?? null;
  if (!name || !slug(name)) throw new InvalidContractor("Give the business a name.");
  if (!kind) throw new InvalidContractor("Choose contractor or engineer.");
  if (!islands.length) throw new InvalidContractor("Choose at least one island.");
  if (website && !/^https?:\/\/[^\s"<>]+$/.test(website)) throw new InvalidContractor("The website has to start with https://");
  if (leadEmail && !/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/.test(leadEmail)) throw new InvalidContractor("Check the email address for introductions.");
  if (licenseCheckedOn) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(licenseCheckedOn) || licenseCheckedOn > today) throw new InvalidContractor("The license check date can't be in the future.");
    if (!licenseNumber || !licenseClass) throw new InvalidContractor("Add the license number and class you saw on the state's search.");
    if ((kind === "engineer") !== (licenseClass === "PE")) throw new InvalidContractor("Engineers need class PE. Contractors need A, C-9, C-37, C-37a or C-43.");
  }
  return {
    id: id ?? slug(name), name, kind, islands,
    services: SERVICES.filter((s) => i.services.includes(s.id)).map((s) => s.id),
    licenseNumber, licenseClass, licenseCheckedOn, phone: t(i.phone), website, about: t(i.about), leadEmail,
    hidden: i.hidden, privateNote: t(i.privateNote),
  };
}

type Column = "name" | "kind" | "islands" | "services" | "licenseNumber" | "licenseClass" | "phone" | "website" | "about" | "leadEmail" | "privateNote";

/** Splits CSV text into rows. Quoted cells may hold commas, line breaks and doubled quotes. */
function csvRows(text: string): string[][] {
  const rows: string[][] = [[]];
  let cell = "", quoted = false;
  const src = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const endCell = () => { rows.at(-1)?.push(cell); cell = ""; };
  for (let n = 0; n < src.length; n++) {
    const ch = src.charAt(n);
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (src[n + 1] === '"') { cell += ch; n++; }
      else quoted = false;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") endCell();
    else if (ch === "\n") { endCell(); rows.push([]); }
    else cell += ch;
  }
  endCell();
  return rows.filter((r) => r.some((c) => c.trim()));
}

/** Reads a contractor spreadsheet saved as CSV. Licenses always come in unchecked. Throws InvalidContractor naming the row at fault. */
export function contractorsFromCsv(text: string, today: string): Contractor[] {
  const [head, ...rows] = csvRows(text);
  const at = (c: Column) => head?.findIndex((h) => h.trim().toLowerCase() === c.toLowerCase()) ?? -1;
  if (!head || at("name") < 0 || at("kind") < 0 || at("islands") < 0) throw new InvalidContractor("The first row needs the columns name, kind and islands.");
  const list = (s: string) => s.split(/[;|]/).map((x) => x.trim());
  return rows.map((r, n) => {
    const v = (c: Column) => (at(c) < 0 ? "" : (r[at(c)] ?? ""));
    try {
      return newContractor(null, { name: v("name"), kind: v("kind").trim(), islands: list(v("islands")), services: list(v("services")), licenseNumber: v("licenseNumber"), licenseClass: v("licenseClass").trim(), licenseCheckedOn: "", phone: v("phone"), website: v("website"), about: v("about"), leadEmail: v("leadEmail"), hidden: false, privateNote: v("privateNote") }, today);
    } catch (err) {
      throw err instanceof InvalidContractor ? new InvalidContractor(`Row ${n + 2}: ${err.message}`) : err;
    }
  });
}
