import { describe, expect, it } from "vitest";
import { AppsScriptLeadSheet } from "./leads-sheet";

const answering = (body: string, status = 200) => new AppsScriptLeadSheet("https://sheet.example/exec", async () => new Response(body, { status }));

describe("adding a request to the Google Sheet", () => {
  it("given the script took the row, then it counts as added", async () => expect(await answering('{"ok":true}').add(["a"])).toBe(true));
  it("given the script refused the row, then it does not", async () => expect(await answering('{"ok":false}').add(["a"])).toBe(false));
  it("given Google's error page with a 200, then it does not", async () => expect(await answering("<html>Sorry</html>").add(["a"])).toBe(false));
  it("given Google can't be reached, then it does not", async () => {
    const down = new AppsScriptLeadSheet("https://sheet.example/exec", () => Promise.reject(new Error("down")));
    expect(await down.add(["a"])).toBe(false);
  });
});
