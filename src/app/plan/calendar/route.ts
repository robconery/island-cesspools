import { calendarFile, fromParams, hawaiiDay, planEvents } from "@/core/plan/model";
import { wire } from "@/wiring";

/** The plan's dates as a calendar file, which iPhone, Mac, Google and Outlook can open. */
export function GET(request: Request) {
  const answers = fromParams(Object.fromEntries(new URL(request.url).searchParams));
  if (!answers) return new Response("That plan link is not complete.", { status: 400 });
  const { appName, now } = wire();
  const at = now();
  return new Response(calendarFile(planEvents(hawaiiDay(at), answers), at, appName), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="cesspool-plan.ics"',
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
