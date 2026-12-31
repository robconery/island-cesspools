import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { RatingLine } from "@/components/rating";
import { KINDS, LICENSE_CLASSES, SERVICES } from "@/core/contractors/model";
import { hawaiiDay, ISLANDS } from "@/core/plan/model";
import { requireOwner } from "@/app/lib/session";
import { wire } from "@/wiring";
import { saveContractorAction } from "../../actions";

const STATE_SEARCH = "https://mypvl.dcca.hawaii.gov/public-license-search/";

export default async function ContractorPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const { id } = await params;
  const c = id === "new" ? null : await wire().contractorDesk.one(id);
  if (!c && id !== "new") notFound();
  const google = c && `https://www.google.com/search?q=${encodeURIComponent(`${c.name} ${ISLANDS.find((i) => i.id === c.islands[0])?.short ?? ""} Hawaii reviews`)}`;
  const field = "field mt-1.5 font-normal";
  return (
    <>
      <Link href="/desk/contractors" className="link inline-flex min-h-11 items-center">All businesses</Link>
      <h1 className="title mt-1">{c?.name ?? "Add a business"}</h1>
      {c && <div className="mt-2 flex flex-wrap items-center gap-x-6"><RatingLine rating={c.rating} />{google && <a className="link inline-flex min-h-11 items-center text-base" href={google} target="_blank" rel="noreferrer">Look up its reviews on Google</a>}</div>}
      {c?.privateNote && <p className="mt-4 max-w-2xl rounded-2xl bg-plumeria/50 p-4 whitespace-pre-line break-words">{c.privateNote}</p>}
      <ActionForm action={saveContractorAction} submit="Save" busy="Saving" className="mt-8 max-w-2xl">
        <input type="hidden" name="id" value={c?.id ?? ""} />
        <div className="mb-8 grid gap-6 sm:grid-cols-2">
          <section className="grid gap-5 rounded-3xl bg-lagoon p-6 sm:col-span-2 sm:grid-cols-3" aria-labelledby="license">
            <div className="sm:col-span-3">
              <h2 id="license" className="subtitle">State license</h2>
              <p className="mt-1 text-base">Find it on the <a className="link" href={STATE_SEARCH} target="_blank" rel="noreferrer">state license search</a>. Fill in the date only when the license shows as active.</p>
            </div>
            <label className="font-semibold">Number<input name="licenseNumber" defaultValue={c?.licenseNumber ?? ""} className={field} /></label>
            <label className="font-semibold">Class<select name="licenseClass" defaultValue={c?.licenseClass ?? ""} className={field}><option value="">Not known</option>{LICENSE_CLASSES.map((x) => <option key={x}>{x}</option>)}</select></label>
            <label className="font-semibold">Checked on<input type="date" name="licenseCheckedOn" max={hawaiiDay(wire().now())} defaultValue={c?.licenseCheckedOn ?? ""} className={field} /></label>
          </section>
          <label className="font-semibold">Business name<input name="name" required defaultValue={c?.name} className={field} /></label>
          <label className="font-semibold">Type<select name="kind" defaultValue={c?.kind ?? "contractor"} className={field}>{KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}</select></label>
          <Checks legend="Islands" name="islands" all={ISLANDS.map((i) => ({ id: i.id, label: i.name }))} on={c?.islands ?? []} />
          <Checks legend="Services" name="services" all={SERVICES} on={c?.services ?? []} />
          <label className="font-semibold">Phone<input name="phone" type="tel" defaultValue={c?.phone ?? ""} className={field} /></label>
          <label className="font-semibold">Website<input name="website" type="url" placeholder="https://" defaultValue={c?.website ?? ""} className={field} /></label>
          <label className="font-semibold sm:col-span-2">Email for introductions<input name="leadEmail" type="email" defaultValue={c?.leadEmail ?? ""} className={field} /><span className="mt-1.5 block text-base font-normal text-ink-2">Leave this blank and introductions come only to you.</span></label>
          <label className="font-semibold sm:col-span-2">What homeowners read about them<textarea name="about" rows={3} defaultValue={c?.about ?? ""} className={`${field} py-3`} /></label>
          <label className="font-semibold sm:col-span-2">Your private note<textarea name="privateNote" rows={3} defaultValue={c?.privateNote ?? ""} className={`${field} py-3`} /></label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 sm:col-span-2"><input type="checkbox" name="hidden" value="yes" defaultChecked={c?.hidden} className="size-6 accent-accent" />Leave this business out of matching</label>
        </div>
      </ActionForm>
    </>
  );
}

function Checks({ legend, name, all, on }: { legend: string; name: string; all: readonly { id: string; label: string }[]; on: readonly string[] }) {
  return (
    <fieldset>
      <legend className="font-semibold">{legend}</legend>
      {all.map((x) => <label key={x.id} className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" name={name} value={x.id} defaultChecked={on.includes(x.id)} className="size-6 shrink-0 accent-accent" />{x.label}</label>)}
    </fieldset>
  );
}
