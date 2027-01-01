import { describe, expect, it } from "vitest";
import { CloudflareVisitorLimit } from "./visitor-limit";

describe("limiting how often one visitor can do something", () => {
  it("given Cloudflare says they are over the limit, then it refuses", async () => {
    expect(await new CloudflareVisitorLimit({ limit: async () => ({ success: false }) }).allows("request", "1.2.3.4")).toBe(false);
  });
  it("given they are under it, then it allows", async () => {
    expect(await new CloudflareVisitorLimit({ limit: async () => ({ success: true }) }).allows("request", "1.2.3.4")).toBe(true);
  });
  it("given the limiter is broken, then it allows", async () => {
    expect(await new CloudflareVisitorLimit({ limit: () => Promise.reject(new Error("down")) }).allows("request", "1.2.3.4")).toBe(true);
  });
  it("given two different actions, then it counts them apart", async () => {
    const keys: string[] = [];
    const limit = new CloudflareVisitorLimit({ limit: async ({ key }) => (keys.push(key), { success: true }) });
    await limit.allows("request", "1.2.3.4");
    await limit.allows("lookup", "1.2.3.4");
    expect(new Set(keys).size).toBe(2);
  });
});
