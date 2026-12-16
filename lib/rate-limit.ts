import { createHash, createHmac } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { agentConcurrentPerIp, agentGlobalConcurrent, agentGlobalRunsPerDay, agentRunTimeoutMs, agentRunsPerDay, trustedProxyHops } from "./agent-config";
import { waitUntil } from "@vercel/functions";
import { KEY_PREFIX, redis } from "./store";

/**
 * Two backends behind one API:
 *
 * - **Upstash Redis** (production on Vercel). Serverless instances share no
 *   memory, so daily counts AND active-run slots live in Redis, checked and
 *   incremented by one Lua script so concurrent requests cannot both squeeze
 *   past a limit. Slots carry a TTL a little past the run cap, so a function
 *   that dies mid-run cannot leak a slot forever.
 * - **Local JSON file + process memory** (dev and tests, no Redis credentials).
 *   Correct for a single long-lived process only.
 */

const RUNS_PER_DAY = agentRunsPerDay();
const WINDOW_MS = 24 * 60 * 60 * 1000;
/** Guard against one visitor holding several streams open at once. */
const MAX_CONCURRENT_PER_IP = agentConcurrentPerIp();

/**
 * Ceilings across every visitor. Per-IP keys are only as trustworthy as the
 * proxy chain (see `clientIp`), so these bound total provider spend even if
 * someone is rotating forged addresses.
 */
const GLOBAL_RUNS_PER_DAY = agentGlobalRunsPerDay();
const MAX_CONCURRENT_GLOBAL = agentGlobalConcurrent();

export const LIMITS = {
  RUNS_PER_DAY,
  MAX_CONCURRENT_PER_IP,
  GLOBAL_RUNS_PER_DAY,
  MAX_CONCURRENT_GLOBAL,
  WINDOW_MS,
} as const;

type Entry = { active: number; resetAt: number };
type PersistedEntry = { count: number; resetAt: number };
type PersistedUsage = {
  entries: Record<string, PersistedEntry>;
  global: PersistedEntry;
};

const buckets = new Map<string, Entry>();
let globalActive = 0;
const dataDirectory = process.env.RATE_LIMIT_DATA_DIR || process.env.X_RADAR_DATA_DIR || path.join(process.cwd(), ".data");
const usagePath = path.join(dataDirectory, "agent-rate-limits.json");
/** A slot outlives the longest possible run, then frees itself. */
const SLOT_TTL_MS = agentRunTimeoutMs() + 60_000;

function hashingSecret() {
  const source = process.env.RATE_LIMIT_HASH_SECRET || process.env.X_RADAR_ADMIN_TOKEN;
  if (!source || source.length < 32) return null;
  return createHash("sha256").update("agent-rate-limit\0").update(source).digest();
}

function quotaKey(ip: string) {
  const secret = hashingSecret();
  // A stable keyed hash is required for persistence without retaining the IP.
  // If it is not configured, use one shared fail-closed bucket rather than
  // writing a raw or reversibly hashed address to disk.
  return secret ? createHmac("sha256", secret).update(ip).digest("hex") : "unconfigured-shared-bucket";
}

function emptyUsage(now: number): PersistedUsage {
  return { entries: {}, global: { count: 0, resetAt: now + WINDOW_MS } };
}

function readUsage(now: number): PersistedUsage {
  try {
    const parsed = JSON.parse(readFileSync(usagePath, "utf8")) as Partial<PersistedUsage>;
    if (!parsed.entries || !parsed.global || typeof parsed.global.count !== "number" || typeof parsed.global.resetAt !== "number") return emptyUsage(now);
    return { entries: parsed.entries, global: parsed.global };
  } catch {
    return emptyUsage(now);
  }
}

function writeUsage(usage: PersistedUsage) {
  mkdirSync(dataDirectory, { recursive: true });
  const temporary = `${usagePath}.tmp`;
  writeFileSync(temporary, JSON.stringify(usage));
  renameSync(temporary, usagePath);
}

function sweep(now: number) {
  for (const [key, entry] of buckets) {
    if (entry.resetAt <= now && entry.active === 0) buckets.delete(key);
  }
}

function getActiveEntry(key: string, resetAt: number): Entry {
  let entry = buckets.get(key);
  if (!entry || (entry.resetAt <= Date.now() && entry.active === 0)) {
    entry = { active: 0, resetAt };
    buckets.set(key, entry);
  }
  return entry;
}

export type RateLimitResult =
  | {
      ok: true;
      remaining: number;
      /** Idempotent — safe to call on success, error, timeout and client abort. */
      release: () => void;
    }
  | { ok: false; reason: string; retryAfterSeconds: number };

const secondsUntil = (deadline: number, now: number) =>
  Math.max(1, Math.ceil((deadline - now) / 1000));

const MESSAGES = {
  perIpBusy: "One run at a time, please — let the current one finish first.",
  daily: `Daily demo limit reached (${RUNS_PER_DAY} runs). This demo runs on free model tiers — try again tomorrow.`,
  globalBusy: "The demo is busy right now — a few runs are already in flight. Try again in a moment.",
  globalDaily:
    "The demo has hit its daily capacity across all visitors — it runs on free model tiers. Try again tomorrow.",
};

/**
 * Reserves one run. On success the caller MUST call the returned `release` when
 * the stream ends, whichever way it ends. Handing back a bound release instead
 * of exporting `releaseRun(ip)` makes double-release and wrong-key release
 * impossible at the type level rather than by convention at each call site.
 */
export async function reserveRun(ip: string): Promise<RateLimitResult> {
  const store = redis();
  return store ? reserveRunInRedis(store, ip) : reserveRunLocally(ip);
}

/**
 * Checks run in the same order as the local backend. Returns
 * `[0, remaining]` on success or `[code, retryAfterMs]` on rejection:
 * 1 per-IP busy, 2 per-IP daily, 3 global busy, 4 global daily.
 */
const RESERVE_SCRIPT = `
local ipCount = tonumber(redis.call("GET", KEYS[1]) or "0")
local globalCount = tonumber(redis.call("GET", KEYS[2]) or "0")
local ipActive = tonumber(redis.call("GET", KEYS[3]) or "0")
local globalActive = tonumber(redis.call("GET", KEYS[4]) or "0")
if ipActive >= tonumber(ARGV[3]) then return {1, 0} end
if ipCount >= tonumber(ARGV[1]) then return {2, redis.call("PTTL", KEYS[1])} end
if globalActive >= tonumber(ARGV[4]) then return {3, 0} end
if globalCount >= tonumber(ARGV[2]) then return {4, redis.call("PTTL", KEYS[2])} end
if redis.call("INCR", KEYS[1]) == 1 then redis.call("PEXPIRE", KEYS[1], ARGV[5]) end
if redis.call("INCR", KEYS[2]) == 1 then redis.call("PEXPIRE", KEYS[2], ARGV[5]) end
redis.call("INCR", KEYS[3])
redis.call("PEXPIRE", KEYS[3], ARGV[6])
redis.call("INCR", KEYS[4])
redis.call("PEXPIRE", KEYS[4], ARGV[6])
return {0, tonumber(ARGV[1]) - ipCount - 1}
`;

const RELEASE_SCRIPT = `
for i = 1, #KEYS do
  if tonumber(redis.call("GET", KEYS[i]) or "0") > 0 then redis.call("DECR", KEYS[i]) end
end
return 0
`;

type RedisClient = NonNullable<ReturnType<typeof redis>>;

async function reserveRunInRedis(store: RedisClient, ip: string): Promise<RateLimitResult> {
  const key = quotaKey(ip);
  const prefix = `${KEY_PREFIX}agent:`;
  const activeKeys = [`${prefix}active:ip:${key}`, `${prefix}active:global`];
  const [code, value] = (await store.eval(
    RESERVE_SCRIPT,
    [`${prefix}count:ip:${key}`, `${prefix}count:global`, ...activeKeys],
    [RUNS_PER_DAY, GLOBAL_RUNS_PER_DAY, MAX_CONCURRENT_PER_IP, MAX_CONCURRENT_GLOBAL, WINDOW_MS, SLOT_TTL_MS].map(String),
  )) as [number, number];

  const retryAfter = (ms: number) => Math.max(1, Math.ceil((ms > 0 ? ms : WINDOW_MS) / 1000));
  if (code === 1) return { ok: false, reason: MESSAGES.perIpBusy, retryAfterSeconds: 30 };
  if (code === 2) return { ok: false, reason: MESSAGES.daily, retryAfterSeconds: retryAfter(value) };
  if (code === 3) return { ok: false, reason: MESSAGES.globalBusy, retryAfterSeconds: 30 };
  if (code === 4) return { ok: false, reason: MESSAGES.globalDaily, retryAfterSeconds: retryAfter(value) };

  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    // waitUntil keeps a serverless instance alive until the write lands (a
    // no-op off Vercel). If it still fails, the slot TTL frees the slot.
    waitUntil(store.eval(RELEASE_SCRIPT, activeKeys, []).catch((error: unknown) => {
      console.error("[rate-limit] slot release failed", error instanceof Error ? error.name : "Error");
    }));
  };
  return { ok: true, remaining: value, release };
}

function reserveRunLocally(ip: string): RateLimitResult {
  const now = Date.now();
  sweep(now);
  const key = quotaKey(ip);
  const usage = readUsage(now);
  if (usage.global.resetAt <= now) usage.global = { count: 0, resetAt: now + WINDOW_MS };
  for (const [storedKey, stored] of Object.entries(usage.entries)) {
    if (stored.resetAt <= now) delete usage.entries[storedKey];
  }
  const persistedEntry = usage.entries[key] ?? { count: 0, resetAt: now + WINDOW_MS };
  const activeEntry = getActiveEntry(key, persistedEntry.resetAt);

  if (activeEntry.active >= MAX_CONCURRENT_PER_IP) {
    return { ok: false, reason: MESSAGES.perIpBusy, retryAfterSeconds: 30 };
  }
  if (persistedEntry.count >= RUNS_PER_DAY) {
    return { ok: false, reason: MESSAGES.daily, retryAfterSeconds: secondsUntil(persistedEntry.resetAt, now) };
  }
  if (globalActive >= MAX_CONCURRENT_GLOBAL) {
    return { ok: false, reason: MESSAGES.globalBusy, retryAfterSeconds: 30 };
  }
  if (usage.global.count >= GLOBAL_RUNS_PER_DAY) {
    return { ok: false, reason: MESSAGES.globalDaily, retryAfterSeconds: secondsUntil(usage.global.resetAt, now) };
  }

  persistedEntry.count += 1;
  usage.entries[key] = persistedEntry;
  usage.global.count += 1;
  writeUsage(usage);
  activeEntry.active += 1;
  globalActive += 1;

  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    if (activeEntry.active > 0) activeEntry.active -= 1;
    if (globalActive > 0) globalActive -= 1;
  };

  return { ok: true, remaining: RUNS_PER_DAY - persistedEntry.count, release };
}

/**
 * Proxy hops between the public internet and this process.
 *
 * Vercel's edge is one hop: it sets `X-Forwarded-For` to the real client
 * address (proxies that append instead, like Railway's, also leave the real
 * address rightmost). Either way the rightmost entry is the only one a visitor
 * cannot forge — everything to its left is visitor-supplied. Reading the
 * leftmost entry (the common mistake) hands the quota key straight to the
 * caller. Raise this only if another trusted proxy or CDN is put in front.
 */
const TRUSTED_PROXY_HOPS = trustedProxyHops();

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

/**
 * Reduces the many spellings of one address to a single bucket key, so a caller
 * cannot multiply its quota just by varying the representation. Returns null for
 * anything that is not recognisably an address.
 */
export function normalizeIp(raw: string | null | undefined): string | null {
  let value = raw?.trim().toLowerCase();
  if (!value) return null;

  // `[::1]:443` / `[::1]`
  const bracketed = value.match(/^\[([^\]]+)\](?::\d+)?$/);
  if (bracketed) value = bracketed[1];
  // `1.2.3.4:5678` — a lone colon can't be IPv6, so it's a port suffix.
  else if (value.split(":").length === 2) value = value.split(":")[0];

  // IPv4-mapped IPv6 is the same host as its IPv4 form.
  const mapped = value.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (mapped) value = mapped[1];

  const v4 = value.match(IPV4);
  if (v4) {
    return v4.slice(1).every((octet) => Number(octet) <= 255) ? value : null;
  }
  if (value.includes(":") && /^[0-9a-f:.]+$/.test(value)) return value;
  return null;
}

/**
 * Best-effort client IP, read from the hop this deployment actually trusts.
 * Falls back to a shared `"unknown"` bucket rather than to an attacker-supplied
 * value — a shared bucket is rate limited too strictly, never too loosely.
 */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const chain = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const candidate = chain[chain.length - TRUSTED_PROXY_HOPS];
    const ip = normalizeIp(candidate);
    if (ip) return ip;
  }
  return normalizeIp(headers.get("x-real-ip")) ?? "unknown";
}
