import { createHash, timingSafeEqual } from "node:crypto";
import { captureOperationalError } from "@/lib/monitoring";
import { runScheduledRadarScan } from "@/lib/x-radar/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const digest = (value: string) => createHash("sha256").update(value).digest();

/**
 * Vercel Cron entry point (schedule in vercel.json). Vercel sends
 * `Authorization: Bearer $CRON_SECRET`; without a configured secret the route
 * refuses everything, so the public can never trigger a paid X request.
 */
export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  const secret = process.env.CRON_SECRET ?? "";
  if (secret.length < 16) return Response.json({ error: "Cron is not configured." }, { status: 503, headers });
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!supplied || !timingSafeEqual(digest(secret), digest(supplied))) {
    return Response.json({ error: "Unauthorized." }, { status: 401, headers });
  }

  try {
    const result = await runScheduledRadarScan(request.signal);
    return Response.json({ result }, { headers });
  } catch (error) {
    captureOperationalError(error, { area: "x-radar", operation: "cron", code: "radar_cron_failed" });
    return Response.json({ error: "Scheduled scan failed." }, { status: 500, headers });
  }
}
