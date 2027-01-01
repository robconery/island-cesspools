import type { VisitorLimit } from "../../core/shared/ports";

/**
 * Cloudflare's rate limiter, set up as VISITOR_LIMIT in cloudflare.config.ts. It counts in
 * memory near the visitor and stores nothing, so no address is kept. If it is missing or
 * fails, people are let through: a broken limiter must not turn away a homeowner.
 */
export class CloudflareVisitorLimit implements VisitorLimit {
  constructor(private readonly limiter: Pick<RateLimit, "limit"> | undefined) {}

  async allows(action: string, visitor: string): Promise<boolean> {
    try {
      return (await this.limiter?.limit({ key: `${action}:${visitor}` }))?.success ?? true;
    } catch {
      return true;
    }
  }
}
