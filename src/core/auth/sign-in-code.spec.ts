import { describe, expect, it } from "vitest";
import type { Mail, Mailer } from "../shared/ports";
import { FixedClock } from "../testing/fakes";
import { RequestSignInCode } from "./commands";
import { maySignIn, RESEND_WAIT_MS, SignInCodeRefused } from "./model";
import type { CodeIssuer, CodeThrottle } from "./ports";

const now = new Date("2026-01-10T12:00:00Z");

class FakeMailer implements Mailer {
  sent: Mail[] = [];
  constructor(private readonly accepts: boolean) {}
  async send(mail: Mail) {
    this.sent.push(mail);
    return this.accepts;
  }
}
const issuer: CodeIssuer = { issue: async () => "123456" };
const brokenIssuer: CodeIssuer = { issue: async () => { throw new Error("db down"); } };
const neverSent: CodeThrottle = { lastIssuedAt: async () => null };
const sentAgo = (ms: number): CodeThrottle => ({ lastIssuedAt: async () => new Date(now.getTime() - ms) });

const request = (email: string, deps: { mailer: Mailer; issuer?: CodeIssuer; throttle?: CodeThrottle; maySignIn?: (email: string) => boolean }) =>
  new RequestSignInCode({
    issuer: deps.issuer ?? issuer,
    throttle: deps.throttle ?? neverSent,
    mailer: deps.mailer,
    clock: new FixedClock(now),
    appName: "Acme",
    maySignIn: deps.maySignIn ?? (() => true),
  }).execute({ email });

describe("requesting a sign-in code", () => {
  describe("given the email provider accepts the message", () => {
    const mailer = new FakeMailer(true);
    describe("when someone asks for a code", () => {
      it("reports the code as sent", async () => {
        expect(await request(" Pat@Example.com ", { mailer })).toBe("pat@example.com");
      });
      it("emails the code to that address", () => {
        expect(mailer.sent[0]).toMatchObject({ to: "pat@example.com", subject: "Your Acme sign-in code: 123456" });
      });
    });
  });

  describe("given the email provider rejects the message", () => {
    describe("when someone asks for a code", () => {
      it("does not report the code as sent", async () => {
        await expect(request("pat@example.com", { mailer: new FakeMailer(false) })).rejects.toBeInstanceOf(SignInCodeRefused);
      });
    });
  });

  describe("given the code cannot be created", () => {
    describe("when someone asks for a code", () => {
      it("sends no email", async () => {
        const mailer = new FakeMailer(true);
        await request("pat@example.com", { mailer, issuer: brokenIssuer }).catch(() => {});
        expect(mailer.sent).toHaveLength(0);
      });
    });
  });

  describe("given an address that is not an email", () => {
    describe("when someone asks for a code", () => {
      it("sends no email", async () => {
        const mailer = new FakeMailer(true);
        await request("not-an-email", { mailer }).catch(() => {});
        expect(mailer.sent).toHaveLength(0);
      });
    });
  });

  describe("given a code went to this address 10 seconds ago", () => {
    describe("when someone asks again", () => {
      it("asks them to wait the remaining 20 seconds", async () => {
        const asked = request("pat@example.com", { mailer: new FakeMailer(true), throttle: sentAgo(10_000) });
        await expect(asked).rejects.toThrow("We just sent a code. Ask again in 20 seconds.");
      });
    });
  });

  describe("given the last code went out longer ago than the wait", () => {
    describe("when someone asks again", () => {
      it("sends a new code", async () => {
        const email = await request("pat@example.com", { mailer: new FakeMailer(true), throttle: sentAgo(RESEND_WAIT_MS) });
        expect(email).toBe("pat@example.com");
      });
    });
  });
});

describe("keeping sign-in to the site's owner", () => {
  const site = { ownerEmail: "Owner@Example.com", dev: false };
  describe("given someone who isn't the owner", () => {
    const mailer = new FakeMailer(true);
    it("refuses them a code", async () => {
      await expect(request("pat@example.com", { mailer, maySignIn: (e) => maySignIn(e, site) })).rejects.toBeInstanceOf(SignInCodeRefused);
    });
    it("sends them nothing", () => expect(mailer.sent).toHaveLength(0));
  });
  it("given the owner, however it is typed, then it lets them in", () => expect(maySignIn(" owner@example.com", site)).toBe(true));
  it("given a live site with no owner set, then it lets nobody in", () => expect(maySignIn("pat@example.com", { ownerEmail: undefined, dev: false })).toBe(false));
  it("given a dev server with no owner set, then it lets anyone in", () => expect(maySignIn("pat@example.com", { ownerEmail: undefined, dev: true })).toBe(true));
});
