import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LookupResult } from "../../core/lookup/queries";
import type { IslandId } from "../../core/plan/model";
import { StateMapLookup } from "./state-map-lookup";

type Answer = object | number | "hang";
type Answers = { geocoder?: Answer; ranked?: Answer; tracts?: Answer; molokai?: Answer };

const placed = (...points: [string, number, number][]) => ({
  result: { addressMatches: points.map(([matchedAddress, x, y]) => ({ matchedAddress, coordinates: { x, y } })) },
});
const cesspool = (tmk: number, track_id: number | null, x: number, y: number) => ({ attributes: { tmk, track_id, x, y } });
const rank = (track_id: number, fin_rank: number) => ({ attributes: { track_id, fin_rank } });
const NOTHING = { features: [] };

/** Answers like the real services: the map service sends its own errors with a 200. */
class FakeServices {
  readonly asked: URL[] = [];
  constructor(private readonly answers: Answers) {}

  readonly fetch = (async (input: string, init: RequestInit) => {
    const url = new URL(input);
    this.asked.push(url);
    const answer = this.answerFor(url);
    if (answer === "hang") {
      return new Promise((_, reject) => init.signal?.addEventListener("abort", () => reject(init.signal?.reason)));
    }
    return typeof answer === "number" ? new Response("no", { status: answer }) : Response.json(answer);
  }) as unknown as typeof fetch;

  private answerFor(url: URL): Answer {
    if (url.hostname === "geocoding.geo.census.gov") return this.answers.geocoder ?? placed();
    if (url.pathname.endsWith("/32/query")) return this.answers.ranked ?? NOTHING;
    if (url.pathname.endsWith("/35/query")) return this.answers.tracts ?? NOTHING;
    if (url.pathname.endsWith("/23/query")) return this.answers.molokai ?? NOTHING;
    return 404;
  }
}

const HILO: [string, number, number] = ["1 TEST ST, HILO, HI, 96720", -155.09, 19.72];
const MOLOKAI: [string, number, number] = ["1 TEST ST, KAUNAKAKAI, HI, 96748", -157.02, 21.09];
const LANAI: [string, number, number] = ["1 TEST ST, LANAI CITY, HI, 96763", -156.92, 20.83];

describe("looking up cesspools near an address", () => {
  let services: FakeServices;
  let result: LookupResult;
  const lookUp = async (answers: Answers, island: IslandId = "hawaii", address = "1 Test St, Hilo") => {
    services = new FakeServices(answers);
    result = await new StateMapLookup(services.fetch, 20).near(address, island);
  };
  const matches = () => (result.status === "found" ? result.matches : []);
  const geocoded = () => services.asked[0].searchParams.get("address");

  describe("given mapped cesspools around a placed address", () => {
    beforeEach(() =>
      lookUp({
        geocoder: placed(HILO),
        ranked: {
          features: [
            cesspool(322000002, 7, -155.0905, 19.72),
            cesspool(322000001, 8, -155.0901, 19.72),
            cesspool(322000001, 8, -155.0902, 19.72),
            cesspool(322000003, 99, -155.091, 19.72),
          ],
        },
        tracts: { features: [rank(7, 3), rank(8, 1)] },
      }),
    );

    it("then they are found", () => expect(result.status).toBe("found"));
    it("then the nearest comes first, once per parcel", () =>
      expect(matches().map((m) => m.tmk)).toEqual(["322000001", "322000002", "322000003"]));
    it("then each has its own area's priority, or null when unranked", () =>
      expect(matches().map((m) => m.priority)).toEqual([1, 3, null]));
    it("then the distance is in meters", () => expect(matches()[0].distanceMeters).toBe(10));
    it("then the label is the matched address", () => expect(result).toHaveProperty("addressLabel", HILO[0]));
  });

  describe("given no mapped cesspool near a placed address", () => {
    beforeEach(() => lookUp({ geocoder: placed(HILO) }));
    it("then it is found with no matches", () => expect(result).toEqual({ status: "found", addressLabel: HILO[0], matches: [] }));
  });

  describe("given an address the geocoder cannot place", () => {
    beforeEach(() => lookUp({ geocoder: placed() }));
    it("then it is not found", () => expect(result.status).toBe("not-found"));
  });

  describe("given an address outside Hawaii", () => {
    beforeEach(() => lookUp({ geocoder: placed(["1 MAIN ST, HILO, CA", -120, 38]) }));
    it("then it is not found", () => expect(result.status).toBe("not-found"));
  });

  describe("given the same street on two islands", () => {
    beforeEach(() => lookUp({ geocoder: placed(HILO, MOLOKAI) }, "molokai"));
    it("then the chosen island wins", () => expect(result).toHaveProperty("addressLabel", MOLOKAI[0]));
  });

  describe("given an address on Molokai", () => {
    beforeEach(() =>
      lookUp({ geocoder: placed(MOLOKAI), molokai: { features: [{ attributes: { tmk: 253000001 }, geometry: { x: -157.02, y: 21.09 } }] } }, "molokai"),
    );
    it("then the cesspool has no priority", () =>
      expect(matches()).toEqual([{ tmk: "253000001", island: "molokai", priority: null, distanceMeters: 0 }]));
  });

  describe("given an address on Lanai, which no map covers", () => {
    beforeEach(() => lookUp({ geocoder: placed(LANAI) }, "lanai"));
    it("then the lookup is unavailable", () => expect(result.status).toBe("unavailable"));
  });

  const ONE = { features: [cesspool(322000001, 8, -155.0901, 19.72)] };
  const failures: [string, Answers][] = [
    ["the geocoder is down", { geocoder: 503 }],
    ["the geocoder is slow", { geocoder: "hang" }],
    ["the map is down", { geocoder: placed(HILO), ranked: 500 }],
    ["the map is slow", { geocoder: placed(HILO), ranked: "hang" }],
    ["the map sends an error with a 200", { geocoder: placed(HILO), ranked: { error: { code: 400 } } }],
    ["the priority layer is down", { geocoder: placed(HILO), ranked: ONE, tracts: 500 }],
  ];
  for (const [what, answers] of failures) {
    describe(`given ${what}`, () => {
      const log = vi.spyOn(console, "error");
      beforeEach(() => {
        log.mockClear();
        return lookUp(answers);
      });
      it("then the lookup is unavailable", () => expect(result.status).toBe("unavailable"));
      it("then nothing is logged", () => expect(log).not.toHaveBeenCalled());
    });
  }

  for (const [typed, sent] of [
    ["1 Test St, Hilo", "1 Test St, Hilo, HI"],
    ["1 Test St, Hilo, HI", "1 Test St, Hilo, HI"],
    ["1 Test St, Hilo, Hawaii 96720", "1 Test St, Hilo, Hawaii 96720"],
    ["1 Test St 96720", "1 Test St 96720"],
    ["1 Hawaii Ave, Hilo", "1 Hawaii Ave, Hilo, HI"],
  ]) {
    describe(`given someone types "${typed}"`, () => {
      beforeEach(() => lookUp({}, "hawaii", typed));
      it(`then "${sent}" is geocoded`, () => expect(geocoded()).toBe(sent));
    });
  }
});
