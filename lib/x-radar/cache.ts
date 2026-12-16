import { createHash } from "node:crypto";
import { readJson, removeJson, writeJson } from "../store";
import { contentMaxAgeHours, manualMonthlyRequestLimit, monthlyRequestLimit } from "./config";
import type { RadarSnapshot } from "./types";

// Storage names. On Vercel these are Upstash Redis keys; locally they are JSON
// files under X_RADAR_DATA_DIR (see lib/store.ts).
const SNAPSHOT = "x-radar";
const USAGE = "x-radar-usage";
const SEEN = "x-radar-seen";
const REMOVALS = "x-radar-removals";
const SCHEDULE = "x-radar-schedule";

type Usage = { month: string; count: number; manualCount?: number };

function removalKey(postId: string) {
  return createHash("sha256").update(`x-radar-removal:${postId}`).digest("hex");
}

/** Time left before X Content must disappear; Redis then deletes it unaided. */
function snapshotTtlMs(snapshot: RadarSnapshot) {
  const refreshedAt = new Date(snapshot.lastRefreshedAt).getTime();
  const maxAgeMs = contentMaxAgeHours() * 3_600_000;
  return Number.isFinite(refreshedAt) ? Math.max(1, refreshedAt + maxAgeMs - Date.now()) : 1;
}

export async function getRadarUsage() {
  const month = new Date().toISOString().slice(0, 7);
  const usage: Usage = (await readJson<Usage>(USAGE)) ?? { month, count: 0, manualCount: 0 };
  const manualCount = usage.month === month && Number.isFinite(usage.manualCount) ? usage.manualCount! : 0;
  const totalCount = usage.month === month && Number.isFinite(usage.count) ? usage.count : 0;
  const totalLimit = monthlyRequestLimit();
  const manualLimit = manualMonthlyRequestLimit();
  return { manualRemaining: Math.max(0, Math.min(manualLimit - manualCount, totalLimit - totalCount)), manualLimit };
}

export async function readSnapshot(): Promise<RadarSnapshot | null> {
  return readJson<RadarSnapshot>(SNAPSHOT);
}

export async function writeSnapshot(snapshot: RadarSnapshot) {
  await writeJson(SNAPSHOT, snapshot, snapshotTtlMs(snapshot));
}

export async function deleteSnapshot() {
  await removeJson(SNAPSHOT);
}

export async function readLastSuccessfulScanAt() {
  const parsed = await readJson<{ lastSuccessfulScanAt?: unknown }>(SCHEDULE);
  if (typeof parsed?.lastSuccessfulScanAt !== "string" || !Number.isFinite(new Date(parsed.lastSuccessfulScanAt).getTime())) return null;
  return parsed.lastSuccessfulScanAt;
}

export async function writeLastSuccessfulScanAt(lastSuccessfulScanAt: string) {
  if (!Number.isFinite(new Date(lastSuccessfulScanAt).getTime())) throw new Error("Invalid Radar scan timestamp");
  await writeJson(SCHEDULE, { lastSuccessfulScanAt });
}

export async function blockedRadarPostIds() {
  const parsed = await readJson<{ hashes?: unknown }>(REMOVALS);
  return new Set(Array.isArray(parsed?.hashes) ? parsed.hashes.filter((value): value is string => typeof value === "string") : []);
}

export async function blockRadarPost(postId: string) {
  const hashes = await blockedRadarPostIds();
  hashes.add(removalKey(postId));
  await writeJson(REMOVALS, { hashes: [...hashes] });
  const snapshot = await readSnapshot();
  if (snapshot?.posts.some((post) => post.id === postId)) await writeSnapshot({ ...snapshot, posts: snapshot.posts.filter((post) => post.id !== postId) });
}

export function radarPostRemovalKey(postId: string) {
  return removalKey(postId);
}

export async function purgeAllRadarContent() {
  await removeJson(SNAPSHOT, REMOVALS, SEEN, SCHEDULE);
}

/** Remove the obsolete deduplication cache left by older deployments. */
export async function clearLegacySeenPostCache() {
  await removeJson(SEEN);
}

export type RadarRequestKind = "scheduled" | "manual";

export async function reserveMonthlyRequest(kind: RadarRequestKind = "scheduled") {
  const month = new Date().toISOString().slice(0, 7);
  let usage: Usage = (await readJson<Usage>(USAGE)) ?? { month, count: 0, manualCount: 0 };
  if (usage.month !== month) usage = { month, count: 0, manualCount: 0 };
  const manualCount = Number.isFinite(usage.manualCount) ? usage.manualCount! : 0;
  const limit = monthlyRequestLimit();
  const manualRequestLimit = manualMonthlyRequestLimit();
  if (usage.count >= limit) return { ok: false as const, reason: "total" as const };
  if (kind === "manual" && manualCount >= manualRequestLimit) return { ok: false as const, reason: "manual" as const };
  const next = { month, count: usage.count + 1, manualCount: manualCount + (kind === "manual" ? 1 : 0) };
  await writeJson(USAGE, next);
  return { ok: true as const, manualRemaining: manualRequestLimit - next.manualCount };
}
