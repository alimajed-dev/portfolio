import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeRedis, type FakeRedis } from "./redis-fake";

const shared = vi.hoisted(() => ({ fake: null as unknown }));
vi.mock("@upstash/redis", () => ({
  Redis: class {
    constructor() {
      return shared.fake as object;
    }
  },
}));
vi.mock("@vercel/functions", () => ({ waitUntil: (promise: Promise<unknown>) => promise }));

let fake: FakeRedis;

/** A fresh module is a fresh serverless instance: no shared memory, same Redis. */
async function instance(env: Record<string, string> = {}) {
  vi.resetModules();
  for (const [key, value] of Object.entries({
    UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
    UPSTASH_REDIS_REST_TOKEN: "test-token",
    RATE_LIMIT_HASH_SECRET: "test-only-rate-limit-secret-that-is-long-enough",
    ...env,
  })) vi.stubEnv(key, value);
  return import("@/lib/rate-limit");
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  fake = createFakeRedis();
  shared.fake = fake;
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("reserveRun with Redis", () => {
  it("shares the daily quota across instances and reports the time until reset", async () => {
    const first = await instance();
    for (let i = 0; i < first.LIMITS.RUNS_PER_DAY; i += 1) {
      const result = await first.reserveRun("203.0.113.7");
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.remaining).toBe(first.LIMITS.RUNS_PER_DAY - (i + 1));
        result.release();
      }
      await flush();
    }

    const second = await instance();
    const denied = await second.reserveRun("203.0.113.7");
    expect(denied.ok).toBe(false);
    if (!denied.ok) {
      expect(denied.reason).toMatch(/daily demo limit/i);
      expect(denied.retryAfterSeconds).toBeGreaterThan(23 * 3600);
    }
  });

  it("enforces one concurrent run per visitor across instances, and release frees it once", async () => {
    const a = await instance();
    const b = await instance();
    const held = await a.reserveRun("1.1.1.1");
    expect(held.ok).toBe(true);

    const blocked = await b.reserveRun("1.1.1.1");
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.reason).toMatch(/one run at a time/i);

    if (held.ok) { held.release(); held.release(); }
    await flush();
    expect(fake.calls.filter((call) => call.method === "eval")).toHaveLength(3);
    expect((await b.reserveRun("1.1.1.1")).ok).toBe(true);
  });

  it("caps concurrent runs across all visitors", async () => {
    const mod = await instance({ AGENT_MAX_CONCURRENT_GLOBAL: "2" });
    expect((await mod.reserveRun("10.0.0.1")).ok).toBe(true);
    expect((await mod.reserveRun("10.0.0.2")).ok).toBe(true);
    const denied = await mod.reserveRun("10.0.0.3");
    expect(denied.ok).toBe(false);
    if (!denied.ok) expect(denied.reason).toMatch(/busy right now/i);
  });

  it("caps total daily runs across all visitors", async () => {
    const mod = await instance({ AGENT_GLOBAL_RUNS_PER_DAY: "3" });
    for (const ip of ["10.0.0.1", "10.0.0.2", "10.0.0.3"]) {
      const result = await mod.reserveRun(ip);
      expect(result.ok).toBe(true);
      if (result.ok) result.release();
      await flush();
    }
    const denied = await mod.reserveRun("10.0.0.4");
    expect(denied.ok).toBe(false);
    if (!denied.ok) expect(denied.reason).toMatch(/daily capacity/i);
  });

  it("frees a slot leaked by a crashed instance once its TTL passes", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const mod = await instance();
    expect((await mod.reserveRun("1.1.1.1")).ok).toBe(true); // never released
    expect((await mod.reserveRun("1.1.1.1")).ok).toBe(false);
    vi.setSystemTime(new Date("2026-01-01T00:04:01Z"));
    expect((await mod.reserveRun("1.1.1.1")).ok).toBe(true);
  });

  it("never sends the raw visitor address to Redis", async () => {
    const mod = await instance();
    await mod.reserveRun("203.0.113.7");
    expect(JSON.stringify(fake.calls)).not.toContain("203.0.113.7");
    expect([...fake.values.keys()].every((key) => key.startsWith("portfolio:agent:"))).toBe(true);
  });

  it("propagates a Redis failure so the route can fail closed", async () => {
    const mod = await instance();
    fake.eval = async () => { throw new Error("network down"); };
    await expect(mod.reserveRun("1.1.1.1")).rejects.toThrow("network down");
  });
});
