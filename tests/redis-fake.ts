/**
 * In-memory stand-in for the Upstash client, shared across module reloads so a
 * test can model several serverless instances talking to one database. `eval`
 * emulates the two rate-limit Lua scripts in `lib/rate-limit.ts`.
 */
export function createFakeRedis() {
  const values = new Map<string, { value: string; expiresAt?: number }>();
  const live = (key: string) => {
    const entry = values.get(key);
    if (entry?.expiresAt !== undefined && entry.expiresAt <= Date.now()) values.delete(key);
    return values.get(key);
  };
  const num = (key: string) => Number(live(key)?.value ?? "0");
  const put = (key: string, value: number, ttlMs?: number) => {
    const previous = live(key);
    values.set(key, { value: String(value), expiresAt: ttlMs !== undefined ? Date.now() + ttlMs : previous?.expiresAt });
  };
  const pttl = (key: string) => {
    const entry = live(key);
    return entry?.expiresAt === undefined ? -1 : entry.expiresAt - Date.now();
  };

  const client = {
    values,
    calls: [] as { method: string; args: unknown[] }[],
    async get(key: string) {
      client.calls.push({ method: "get", args: [key] });
      return live(key)?.value ?? null;
    },
    async set(key: string, value: string, options?: { px?: number }) {
      client.calls.push({ method: "set", args: [key, value, options] });
      values.set(key, { value, expiresAt: options?.px !== undefined ? Date.now() + options.px : undefined });
      return "OK";
    },
    async del(...keys: string[]) {
      client.calls.push({ method: "del", args: keys });
      keys.forEach((key) => values.delete(key));
      return keys.length;
    },
    async eval(script: string, keys: string[], args: string[]) {
      client.calls.push({ method: "eval", args: [keys, args] });
      if (!script.includes("PTTL")) {
        for (const key of keys) if (num(key) > 0) put(key, num(key) - 1);
        return 0;
      }
      const [runsPerDay, globalRunsPerDay, maxPerIp, maxGlobal, windowMs, slotTtlMs] = args.map(Number);
      const [ipCount, globalCount, ipActive, globalActive] = keys;
      if (num(ipActive) >= maxPerIp) return [1, 0];
      if (num(ipCount) >= runsPerDay) return [2, pttl(ipCount)];
      if (num(globalActive) >= maxGlobal) return [3, 0];
      if (num(globalCount) >= globalRunsPerDay) return [4, pttl(globalCount)];
      const used = num(ipCount);
      put(ipCount, used + 1, live(ipCount) ? undefined : windowMs);
      put(globalCount, num(globalCount) + 1, live(globalCount) ? undefined : windowMs);
      put(ipActive, num(ipActive) + 1, slotTtlMs);
      put(globalActive, num(globalActive) + 1, slotTtlMs);
      return [0, runsPerDay - used - 1];
    },
  };
  return client;
}

export type FakeRedis = ReturnType<typeof createFakeRedis>;
