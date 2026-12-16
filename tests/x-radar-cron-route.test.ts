import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const service = vi.hoisted(() => ({ runScheduledRadarScan: vi.fn() }));
const monitoring = vi.hoisted(() => ({ captureOperationalError: vi.fn() }));
vi.mock("@/lib/x-radar/service", () => service);
vi.mock("@/lib/monitoring", () => monitoring);

import { GET } from "@/app/api/conversation-radar/cron/route";

const SECRET = "cron-secret-that-is-long-enough";
const call = (authorization?: string) =>
  GET(new Request("https://majedali.com/api/conversation-radar/cron", { headers: authorization ? { authorization } : {} }));

beforeEach(() => {
  service.runScheduledRadarScan.mockReset().mockResolvedValue("not_due");
  monitoring.captureOperationalError.mockReset();
});
afterEach(() => vi.unstubAllEnvs());

describe("Radar cron route", () => {
  it("refuses everything when CRON_SECRET is not configured", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await call(`Bearer ${SECRET}`)).status).toBe(503);
    expect(service.runScheduledRadarScan).not.toHaveBeenCalled();
  });

  it("rejects a missing or wrong secret", async () => {
    vi.stubEnv("CRON_SECRET", SECRET);
    expect((await call()).status).toBe(401);
    expect((await call("Bearer wrong")).status).toBe(401);
    expect(service.runScheduledRadarScan).not.toHaveBeenCalled();
  });

  it("runs one scheduler tick for Vercel Cron", async () => {
    vi.stubEnv("CRON_SECRET", SECRET);
    service.runScheduledRadarScan.mockResolvedValue("scanned");
    const response = await call(`Bearer ${SECRET}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ result: "scanned" });
  });

  it("reports a failed scan without leaking details", async () => {
    vi.stubEnv("CRON_SECRET", SECRET);
    service.runScheduledRadarScan.mockRejectedValue(new Error("X said no: token abc"));
    const response = await call(`Bearer ${SECRET}`);
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("abc");
    expect(monitoring.captureOperationalError).toHaveBeenCalledOnce();
  });
});
