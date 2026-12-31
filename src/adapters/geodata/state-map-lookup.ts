import { z } from "zod";
import type { CesspoolLookup, CesspoolMatch, LookupResult } from "../../core/lookup/queries";
import type { IslandId, Priority } from "../../core/plan/model";

/** Free, no key, run by the US Census Bureau. */
const GEOCODER = "https://geocoding.geo.census.gov/geocoder/locations/onelineaddress";
/** Hawaii Statewide GIS Program. */
const STATE_MAP = "https://geodata.hawaii.gov/arcgis/rest/services/Infrastructure/MapServer";

/** UH Cesspool Prioritization Tool points (2022): Hawaii Island, Maui, Oahu and Kauai. */
const RANKED_CESSPOOLS = 32;
/** The tool's census tract layer. Its fin_rank is the published priority level. */
const TRACT_PRIORITY = 35;
/** Department of Health points (2010). class_iv counts the cesspools on a parcel. */
const MOLOKAI_SYSTEMS = 23;

/** A geocoded address sits on the street, so look far enough to reach a cesspool behind a deep lot. */
const RADIUS_METERS = 150;
const MAX_MATCHES = 8;
/** For the whole lookup, not for each request. */
const TIMEOUT_MS = 8000;

type Point = { lon: number; lat: number };
type Place = Point & { label: string; island: IslandId };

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
const Ranks = z.object({
  features: z.array(z.object({ attributes: z.object({ track_id: z.number(), fin_rank: z.number() }) })),
});

/**
 * Finds mapped cesspools near a street address: the Census geocoder places the
 * address, then the state's map service lists the cesspools around that point.
 *
 * - `found` with no matches: the address was placed, and nothing is mapped nearby.
 * - `not-found`: the address could not be placed in Hawaii.
 * - `unavailable`: a service failed or was slow, or the address is on Lanai, which
 *   no public cesspool map covers.
 *
 * The address goes to the Census Bureau and nowhere else. It is never logged, and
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
    try {
      const place = await this.place(address, island, signal);
      if (!place) return { status: "not-found" };
      if (place.island === "lanai") return { status: "unavailable" };
      const matches = place.island === "molokai" ? await this.onMolokai(place, signal) : await this.ranked(place, signal);
      return { status: "found", addressLabel: place.label, matches };
    } catch {
      return { status: "unavailable" };
    }
  }

  /** Prefers a match on the chosen island, then takes one on any other island. */
  private async place(address: string, island: IslandId, signal: AbortSignal): Promise<Place | null> {
    const params = { address: inHawaii(address), benchmark: "Public_AR_Current", format: "json" };
    const found = Geocoded.parse(await this.get(GEOCODER, params, signal));
    const places = found.result.addressMatches.flatMap((m): Place[] => {
      const point = { lon: m.coordinates.x, lat: m.coordinates.y };
      const on = islandAt(point);
      return on ? [{ ...point, label: m.matchedAddress, island: on }] : [];
    });
    return places.find((p) => p.island === island) ?? places[0] ?? null;
  }

  private async ranked(place: Place, signal: AbortSignal): Promise<CesspoolMatch[]> {
    const params = { ...around(place), outFields: "tmk,track_id,x,y", returnGeometry: "false" };
    const { features } = RankedPoints.parse(await this.get(`${STATE_MAP}/${RANKED_CESSPOOLS}/query`, params, signal));
    const near = nearestPerParcel(
      place,
      features.map(({ attributes: a }) => ({ tmk: a.tmk, tract: a.track_id, lon: a.x, lat: a.y })),
    );
    const ranks = await this.ranks(near.map((n) => n.tract), signal);
    return near.map((n) => ({
      tmk: String(n.tmk),
      island: place.island,
      priority: (n.tract !== null && ranks.get(n.tract)) || null,
      distanceMeters: n.distanceMeters,
    }));
  }

  private async ranks(tracts: (number | null)[], signal: AbortSignal): Promise<Map<number, Priority>> {
    const ids = [...new Set(tracts.filter((t) => t !== null))];
    if (ids.length === 0) return new Map();
    const params = { where: `track_id IN (${ids.join(",")})`, outFields: "track_id,fin_rank", returnGeometry: "false", f: "json" };
    const { features } = Ranks.parse(await this.get(`${STATE_MAP}/${TRACT_PRIORITY}/query`, params, signal));
    return new Map(features.flatMap(({ attributes: a }) => (isPriority(a.fin_rank) ? [[a.track_id, a.fin_rank] as const] : [])));
  }

  /** Molokai is not in the prioritization tool's public data, so its cesspools have no priority. */
  private async onMolokai(place: Place, signal: AbortSignal): Promise<CesspoolMatch[]> {
    const params = { ...around(place), where: "class_iv > 0", outFields: "tmk", outSR: "4326" };
    const { features } = MolokaiPoints.parse(await this.get(`${STATE_MAP}/${MOLOKAI_SYSTEMS}/query`, params, signal));
    const near = nearestPerParcel(place, features.map((f) => ({ tmk: f.attributes.tmk, lon: f.geometry.x, lat: f.geometry.y })));
    return near.map((n) => ({ tmk: String(n.tmk), island: "molokai", priority: null, distanceMeters: n.distanceMeters }));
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

function islandAt({ lon, lat }: Point): IslandId | null {
  const hit = (Object.keys(BOUNDS) as IslandId[]).find((id) => {
    const [west, south, east, north] = BOUNDS[id];
    return lon >= west && lon <= east && lat >= south && lat <= north;
  });
  return hit ?? null;
}

const around = ({ lon, lat }: Point) => ({
  geometry: `${lon},${lat}`,
  geometryType: "esriGeometryPoint",
  inSR: "4326",
  spatialRel: "esriSpatialRelIntersects",
  distance: String(RADIUS_METERS),
  units: "esriSRUnit_Meter",
  f: "json",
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
