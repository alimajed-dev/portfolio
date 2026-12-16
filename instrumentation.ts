import * as Sentry from "@sentry/nextjs";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config");
    // Serverless instances are frozen between requests, so timers can't be
    // trusted there; on Vercel the daily cron (vercel.json) drives scans.
    if (!process.env.VERCEL) {
      const { startRadarScheduler } = await import("./lib/x-radar/service");
      startRadarScheduler();
    }
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

export const onRequestError = Sentry.captureRequestError;
