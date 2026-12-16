import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { Redis } from "@upstash/redis";

/**
 * Shared state for serverless hosting (Vercel). Each function instance has its
 * own memory and a throwaway disk, so anything that must survive between
 * requests — rate-limit counters, Radar data — lives in Upstash Redis.
 *
 * Without Redis credentials (local dev, tests) the same API falls back to JSON
 * files under `.data/`, which is correct for a single long-lived process only.
 *
 * Both names are accepted: Vercel's Upstash integration sets `KV_REST_API_*`,
 * Upstash's own console shows `UPSTASH_REDIS_REST_*`.
 */
function redisCredentials() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
}

let client: Redis | null = null;
let clientKey = "";

/** The Redis client, or null when the file fallback is in use. */
export function redis(): Redis | null {
  const credentials = redisCredentials();
  if (!credentials) return null;
  const key = `${credentials.url}\0${credentials.token}`;
  if (!client || clientKey !== key) {
    client = new Redis({ ...credentials, automaticDeserialization: false });
    clientKey = key;
  }
  return client;
}

/** Namespaces every key so the database can be shared safely. */
export const KEY_PREFIX = "portfolio:";

function dataDirectory() {
  return process.env.X_RADAR_DATA_DIR || path.join(process.cwd(), ".data");
}

const filePath = (name: string) => path.join(dataDirectory(), `${name}.json`);

export async function readJson<T>(name: string): Promise<T | null> {
  const store = redis();
  try {
    const raw = store ? await store.get<string>(KEY_PREFIX + name) : await readFile(filePath(name), "utf8");
    return raw == null ? null : (JSON.parse(raw) as T);
  } catch (error) {
    if (store) throw error; // A Redis outage must not look like "no data".
    return null;
  }
}

/** `ttlMs` makes Redis delete the value on its own; the file fallback ignores it. */
export async function writeJson(name: string, value: unknown, ttlMs?: number) {
  const serialized = JSON.stringify(value);
  const store = redis();
  if (store) {
    if (ttlMs !== undefined) await store.set(KEY_PREFIX + name, serialized, { px: Math.max(1, Math.ceil(ttlMs)) });
    else await store.set(KEY_PREFIX + name, serialized);
    return;
  }
  await mkdir(dataDirectory(), { recursive: true });
  const target = filePath(name);
  const temporary = `${target}.tmp`;
  await writeFile(temporary, serialized);
  await rename(temporary, target);
}

export async function removeJson(...names: string[]) {
  const store = redis();
  if (store) {
    if (names.length) await store.del(...names.map((name) => KEY_PREFIX + name));
    return;
  }
  await Promise.all(names.map(async (name) => {
    try { await unlink(filePath(name)); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
  }));
}
