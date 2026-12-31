import { z } from "zod";
import type { CesspoolLookup, CesspoolMatch, LookupResult } from "../../core/lookup/queries";
import type { IslandId, Priority } from "../../core/plan/model";

/** Free, no key, run by the US Census Bureau. */
const GEOCODER = "https://geocoding.geo.census.gov/geocoder/locations/onelineaddress";
/** Hawaii Statewide GIS Program. */
const STATE_MAP = "https://geodata.hawaii.gov/arcgis/rest/services/Infrastructure/MapServer";
const ALL_PARCELS = "https://geodata.hawaii.gov/arcgis/rest/services/ParcelsZoning/MapServer/25";

/** UH Cesspool Prioritization Tool points (2022): Hawaii Island, Maui, Oahu and Kauai. */
const RANKED_CESSPOOLS = 32;
/** The tool's public map colors census tracts, so this layer's fin_rank is an area's priority level. */
const TRACT_PRIORITY = 35;
/** Department of Health points (2010). class_iv counts the cesspools on a parcel. */
const MOLOKAI_SYSTEMS = 23;

/** A geocoded address sits on the street, so look far enough to reach a cesspool behind a deep lot. */
const RADIUS_METERS = 150;
const MAX_MATCHES = 8;
/** For the whole lookup, not for each request. */
const TIMEOUT_MS = 8000;

type Point = { lon: number; lat: number };
type Place = Point & { label: string };
type Parcel = { tmk: number; label: string; island: IslandId };
type Near = { tmk: number; distanceMeters: number };

/** [west, south, east, north] in degrees. No two overlap. */
const BOUNDS: Record<IslandId, readonly [number, number, number, number]> = {
  hawaii: [-156.1, 18.85, -154.75, 20.3],
  maui: [-156.7, 20.55, -155.95, 21.05],
  oahu: [-158.3, 21.2, -157.6, 21.75],
  kauai: [-159.82, 21.83, -159.25, 22.27],
  molokai: [-157.35, 21.03, -156.7, 21.25],
  lanai: [-157.1, 20.7, -156.79, 20.95],
};

const Geocoded = z.object({
  result: z.object({
    addressMatches: z.array(z.object({ matchedAddress: z.string(), coordinates: z.object({ x: z.number(), y: z.number() }) })),
  }),
});
const RankedPoints = z.object({
  features: z.array(z.object({ attributes: z.object({ tmk: z.number(), track_id: z.number().nullable(), x: z.number(), y: z.number() }) })),
});
const MolokaiPoints = z.object({
  features: z.array(z.object({ attributes: z.object({ tmk: z.number() }), geometry: z.object({ x: z.number(), y: z.number() }) })),
});
const Counted = z.object({ count: z.number() });
const Ranks = z.object({
  features: z.array(z.object({ attributes: z.object({ track_id: z.number(), fin_rank: z.number() }) })),
});

/**
 * Finds mapped cesspools near a street address: the Census geocoder places the
 * address, then the state's map service lists the cesspools around that point.
 * It also takes a parcel number (TMK) in place of an address. That is exact, and
 * it is the fallback where the geocoder is weak, above all on Molokai.
 *
 * - `found` with no matches: the place is known, and nothing is mapped there.
 * - `not-found`: no such address on the chosen island, or no such parcel.
 * - `unavailable`: a service failed or was slow, or the place is on Lanai, which
 *   no public cesspool map covers.
 *
 * An address goes to the Census Bureau and nowhere else. It is never logged, and
 * neither are errors, because a failed request can carry the address in its URL.
 */
export class StateMapLookup implements CesspoolLookup {
  constructor(
    // Wrapped because Workers refuses a bare `fetch` called as a method.
    private readonly fetcher: typeof fetch = (input, init) => fetch(input, init),
    private readonly timeoutMs: number = TIMEOUT_MS,
  ) {}

  async near(address: string, island: IslandId): Promise<LookupResult> {
    const signal = AbortSignal.timeout(this.timeoutMs);
    const parcel = parcelIn(address, island);
    if ((parcel?.island ?? island) === "lanai") return { status: "unavailable" };
    try {
      return parcel ? await this.onParcel(parcel, signal) : await this.aroundAddress(address, island, signal);
    } catch {
      return { status: "unavailable" };
    }
  }

  private async aroundAddress(address: string, island: IslandId, signal: AbortSignal): Promise<LookupResult> {
    const place = await this.place(address, island, signal);
    if (!place) return { status: "not-found" };
    const points = await this.points(island, around(place), signal);
    const near = nearestPerParcel(place, points);
    return { status: "found", addressLabel: place.label, matches: await this.withPriority(near, island, signal) };
  }

  private async onParcel(parcel: Parcel, signal: AbortSignal): Promise<LookupResult> {
    const where = `tmk = ${parcel.tmk}`;
    const [first] = await this.points(parcel.island, { where }, signal);
    if (!first) {
      const { count } = Counted.parse(await this.get(`${ALL_PARCELS}/query`, { where, returnCountOnly: "true", f: "json" }, signal));
      if (count === 0) return { status: "not-found" };
    }
    const near = first ? [{ ...first, distanceMeters: 0 }] : [];
    return { status: "found", addressLabel: parcel.label, matches: await this.withPriority(near, parcel.island, signal) };
  }

  /**
   * The geocoder guesses: asked for "15-3022 Kauhale St" it can answer with number
   * 3022 on another island. So the house number and the island must both agree.
   */
  private async place(address: string, island: IslandId, signal: AbortSignal): Promise<Place | null> {
    const params = { address: inHawaii(address), benchmark: "Public_AR_Current", format: "json" };
    const { result } = Geocoded.parse(await this.get(GEOCODER, params, signal));
    const match = result.addressMatches.find((m) => houseNumber(m.matchedAddress) === houseNumber(address) && isOn(island, m.coordinates));
    return match ? { lon: match.coordinates.x, lat: match.coordinates.y, label: match.matchedAddress } : null;
  }

  private async points(island: IslandId, filter: Record<string, string>, signal: AbortSignal) {
    if (island === "molokai") {
      const where = filter.where ? `${filter.where} AND class_iv > 0` : "class_iv > 0";
      const params = { ...filter, where, outFields: "tmk", outSR: "4326", f: "json" };
      const { features } = MolokaiPoints.parse(await this.get(`${STATE_MAP}/${MOLOKAI_SYSTEMS}/query`, params, signal));
      // Molokai is not in the prioritization tool's public data, so it has no ranked tracts.
      return features.map(({ attributes: a, geometry: g }) => ({ tmk: a.tmk, tract: null, lon: g.x, lat: g.y }));
    }
    const params = { ...filter, outFields: "tmk,track_id,x,y", returnGeometry: "false", f: "json" };
    const { features } = RankedPoints.parse(await this.get(`${STATE_MAP}/${RANKED_CESSPOOLS}/query`, params, signal));
    return features.map(({ attributes: a }) => ({ tmk: a.tmk, tract: a.track_id, lon: a.x, lat: a.y }));
  }

  private async withPriority(near: (Near & { tract: number | null })[], island: IslandId, signal: AbortSignal): Promise<CesspoolMatch[]> {
    const ranks = await this.ranks(near.map((n) => n.tract), signal);
    return near.map(({ tmk, tract, distanceMeters }) => ({
      tmk: String(tmk),
      island,
      priority: (tract !== null && ranks.get(tract)) || null,
      distanceMeters,
    }));
  }

  private async ranks(tracts: (number | null)[], signal: AbortSignal): Promise<Map<number, Priority>> {
    const ids = [...new Set(tracts.filter((t) => t !== null))];
    if (ids.length === 0) return new Map();
    const params = { where: `track_id IN (${ids.join(",")})`, outFields: "track_id,fin_rank", returnGeometry: "false", f: "json" };
    const { features } = Ranks.parse(await this.get(`${STATE_MAP}/${TRACT_PRIORITY}/query`, params, signal));
    return new Map(features.flatMap(({ attributes: a }) => (isPriority(a.fin_rank) ? [[a.track_id, a.fin_rank] as const] : [])));
  }

  /** The map service reports its own errors with a 200, so the callers' parsing catches those. */
  private async get(url: string, params: Record<string, string>, signal: AbortSignal): Promise<unknown> {
    const res = await this.fetcher(`${url}?${new URLSearchParams(params)}`, { signal });
    if (!res.ok) throw new Error(`Answered ${res.status}`);
    return res.json();
  }
}

/** The geocoder needs a state or a ZIP code, and people often leave both out. */
function inHawaii(address: string): string {
  const line = address.trim().replace(/\s+/g, " ");
  return /\b(hi|hawaii|hawai[ʻ'‘’]i)\.?(\s+\d{5}(-\d{4})?)?$|\b96[78]\d{2}(-\d{4})?$/i.test(line) ? line : `${line}, HI`;
}

const houseNumber = (address: string) => address.trim().split(/[\s,]/)[0].toUpperCase();

function isOn(island: IslandId, { x, y }: { x: number; y: number }): boolean {
  const [west, south, east, north] = BOUNDS[island];
  return x >= west && x <= east && y >= south && y <= north;
}

/**
 * Reads a Tax Map Key such as 2-5-3-001-001, (2) 5-3-001:001 or 253001001. The first
 * digit is the county. Bills often leave it out, and the chosen island supplies it.
 * A trailing 4-digit condo unit number is dropped, because the map stops at the parcel.
 */
function parcelIn(text: string, chosen: IslandId): Parcel | null {
  const line = text.trim().replace(/^tmk\b[\s:#]*/i, "");
  const parts = /^\(?([1-4])?\)?[-\s]*(\d)[-\s]?(\d)[-\s]?(\d{3})[-:\s]?(\d{3})(?:[-:\s]?\d{4})?$/.exec(line);
  if (!parts) return null;
  const [, county = COUNTY_DIGIT[chosen], zone, section, plat, parcel] = parts;
  return {
    tmk: Number(county + zone + section + plat + parcel),
    label: `Parcel ${[county, zone, section, plat, parcel].join("-")}`,
    island: parcelIsland(county, zone, section),
  };
}

const COUNTY_DIGIT: Record<IslandId, string> = { oahu: "1", maui: "2", molokai: "2", lanai: "2", hawaii: "3", kauai: "4" };

function parcelIsland(county: string, zone: string, section: string): IslandId {
  if (county === "1") return "oahu";
  if (county === "3") return "hawaii";
  if (county === "4") return "kauai";
  if (zone === "5") return "molokai";
  return zone === "4" && section === "9" ? "lanai" : "maui";
}

const around = ({ lon, lat }: Point) => ({
  geometry: `${lon},${lat}`,
  geometryType: "esriGeometryPoint",
  inSR: "4326",
  spatialRel: "esriSpatialRelIntersects",
  distance: String(RADIUS_METERS),
  units: "esriSRUnit_Meter",
});

/** Nearest first, one entry per parcel. */
function nearestPerParcel<T extends Point & { tmk: number }>(from: Point, points: T[]) {
  const seen = new Set<number>();
  return points
    .map((p) => ({ ...p, distanceMeters: Math.round(metersBetween(from, p)) }))
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .filter((p) => !seen.has(p.tmk) && seen.add(p.tmk))
    .slice(0, MAX_MATCHES);
}

/** Flat-earth distance, accurate to well under a meter over these distances. */
function metersBetween(a: Point, b: Point): number {
  const perDegree = 111_195;
  const dx = (b.lon - a.lon) * Math.cos((a.lat * Math.PI) / 180);
  return Math.hypot(dx, b.lat - a.lat) * perDegree;
}

const isPriority = (rank: number): rank is Priority => rank === 1 || rank === 2 || rank === 3;
