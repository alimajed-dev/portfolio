import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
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

let fake: FakeRedis;
let directory: string | undefined;

beforeEach(() => {
  vi.resetModules();
  fake = createFakeRedis();
  shared.fake = fake;
});

afterEach(async () => {
  vi.unstubAllEnvs();
  if (directory) await rm(directory, { recursive: true, force: true });
  directory = undefined;
});

describe("store", () => {
  it("uses Redis when either credential naming scheme is configured", async () => {
    vi.stubEnv("KV_REST_API_URL", "https://example.upstash.io");
    vi.stubEnv("KV_REST_API_TOKEN", "token");
    const store = await import("@/lib/store");
    await store.writeJson("thing", { a: 1 }, 5_000);
    expect(fake.calls[0]).toEqual({ method: "set", args: ["portfolio:thing", "{\"a\":1}", { px: 5_000 }] });
    await expect(store.readJson("thing")).resolves.toEqual({ a: 1 });
    await store.removeJson("thing");
    await expect(store.readJson("thing")).resolves.toBeNull();
  });

  it("surfaces Redis errors instead of reporting missing data", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token");
    fake.get = async () => { throw new Error("down"); };
    const store = await import("@/lib/store");
    await expect(store.readJson("thing")).rejects.toThrow("down");
  });

  it("falls back to JSON files when Redis is not configured", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("KV_REST_API_URL", "");
    directory = await mkdtemp(path.join(os.tmpdir(), "portfolio-store-"));
    vi.stubEnv("X_RADAR_DATA_DIR", directory);
    const store = await import("@/lib/store");
    await store.writeJson("thing", { a: 1 });
    expect(JSON.parse(await readFile(path.join(directory, "thing.json"), "utf8"))).toEqual({ a: 1 });
    await expect(store.readJson("missing")).resolves.toBeNull();
    expect(fake.calls).toEqual([]);
  });
});

describe("Radar snapshot retention in Redis", () => {
  it("gives the snapshot a TTL that ends at the content retention limit", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token");
    vi.stubEnv("X_CONTENT_MAX_AGE_HOURS", "12");
    const { writeSnapshot } = await import("@/lib/x-radar/cache");
    const twoHoursAgo = new Date(Date.now() - 2 * 3_600_000).toISOString();
    await writeSnapshot({ posts: [], lastRefreshedAt: twoHoursAgo, source: "x", stats: { scanned: 0, rejected: 0, opportunities: 0 } });
    const [, , options] = fake.calls.find((call) => call.method === "set")!.args as [string, string, { px: number }];
    expect(options.px).toBeGreaterThan(10 * 3_600_000 - 5_000);
    expect(options.px).toBeLessThanOrEqual(10 * 3_600_000);
  });
});
