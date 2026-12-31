import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LookupResult } from "../../core/lookup/queries";
import type { IslandId } from "../../core/plan/model";
import { StateMapLookup } from "./state-map-lookup";

type Answer = object | number | "hang";
type Answers = { geocoder?: Answer; ranked?: Answer; tracts?: Answer; molokai?: Answer; parcels?: Answer };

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
    if (url.pathname.endsWith("/MapServer/25/query")) return this.answers.parcels ?? { count: 0 };
    return 404;
  }
}

const HILO: [string, number, number] = ["1 TEST ST, HILO, HI, 96720", -155.09, 19.72];
const MOLOKAI: [string, number, number] = ["1 TEST ST, KAUNAKAKAI, HI, 96748", -157.02, 21.09];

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

  describe("given the only match is on another island", () => {
    beforeEach(() => lookUp({ geocoder: placed(HILO) }, "molokai"));
    it("then it is not found", () => expect(result.status).toBe("not-found"));
  });

  describe("given the geocoder answers with a different house number", () => {
    beforeEach(() => lookUp({ geocoder: placed(HILO) }, "hawaii", "15-1 Test St, Hilo"));
    it("then it is not found", () => expect(result.status).toBe("not-found"));
  });

  describe("given an address on Molokai", () => {
    beforeEach(() =>
      lookUp({ geocoder: placed(MOLOKAI), molokai: { features: [{ attributes: { tmk: 253000001 }, geometry: { x: -157.02, y: 21.09 } }] } }, "molokai"),
    );
    it("then the cesspool has no priority", () =>
      expect(matches()).toEqual([{ tmk: "253000001", island: "molokai", priority: null, distanceMeters: 0 }]));
  });

  describe("given an address on Lanai, which no map covers", () => {
    beforeEach(() => lookUp({}, "lanai"));
    it("then the lookup is unavailable", () => expect(result.status).toBe("unavailable"));
    it("then the address is sent nowhere", () => expect(services.asked).toHaveLength(0));
  });

  describe("given a parcel number with a mapped cesspool", () => {
    beforeEach(() => lookUp({ ranked: { features: [cesspool(322000001, 8, -155.09, 19.72)] }, tracts: { features: [rank(8, 2)] } }, "hawaii", "3-2-2-000-001"));
    it("then that parcel is the match", () =>
      expect(result).toEqual({
        status: "found",
        addressLabel: "Parcel 3-2-2-000-001",
        matches: [{ tmk: "322000001", island: "hawaii", priority: 2, distanceMeters: 0 }],
      }));
  });

  describe("given a real parcel with no mapped cesspool", () => {
    beforeEach(() => lookUp({ parcels: { count: 1 } }, "hawaii", "3-2-2-000-009"));
    it("then it is found with no matches", () => expect(matches()).toEqual([]));
    it("then it is not reported as missing", () => expect(result.status).toBe("found"));
  });

  describe("given a parcel number that does not exist", () => {
    beforeEach(() => lookUp({}, "hawaii", "3-9-9-999-999"));
    it("then it is not found", () => expect(result.status).toBe("not-found"));
  });

  for (const [typed, island, where] of [
    ["TMK: (2) 5-3-001:001", "maui", "tmk = 253001001 AND class_iv > 0"],
    ["5-3-001-001", "molokai", "tmk = 253001001 AND class_iv > 0"],
    ["2220000010000", "hawaii", "tmk = 222000001"],
    ["220000010000", "hawaii", "tmk = 322000001"],
  ] as const) {
    describe(`given someone on ${island} types "${typed}"`, () => {
      beforeEach(() => lookUp({}, island, typed));
      it(`then the map is asked for ${where}`, () => expect(services.asked[0].searchParams.get("where")).toBe(where));
    });
  }

  describe("given a Lanai parcel number", () => {
    beforeEach(() => lookUp({}, "maui", "2-4-9-001-001"));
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
