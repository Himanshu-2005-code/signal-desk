import { describe, expect, it } from "vitest";
import { readLines, splitLines } from "@/lib/client/ndjson";
import { TtlCache } from "@/lib/cache";
import { clientKey, RateLimiter } from "@/lib/rateLimit";

describe("small utilities", () => {
  it("splits complete JSON lines and keeps the rest", () => {
    expect(splitLines('{"value":1}\n{"b":')).toEqual({ lines: [{ value: 1 }], rest: '{"b":' });
  });

  it("reads a stream that arrives in pieces", async () => {
    const encoder = new TextEncoder();
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode('{"count":1}\n{"count"'));
        controller.enqueue(encoder.encode(":2}"));
        controller.close();
      },
    });
    const seen: unknown[] = [];
    await readLines(body, (line) => seen.push(line));
    expect(seen).toEqual([{ count: 1 }, { count: 2 }]);
  });

  it("limits requests per client in a sliding window", () => {
    const limiter = new RateLimiter(2, 1_000);
    expect([
      limiter.allow("ip", 0),
      limiter.allow("ip", 1),
      limiter.allow("ip", 2),
      limiter.allow("ip", 1_500),
    ]).toEqual([true, true, false, true]);
    expect(clientKey(new Headers({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" }))).toBe("1.2.3.4");
  });

  it("expires cache entries and evicts the oldest when full", () => {
    const cache = new TtlCache<number>(2, 1_000);
    cache.set("a", 1);
    cache.set("b", 2);
    cache.set("c", 3);
    expect(cache.get("a")).toBeUndefined();
    expect(cache.get("c")).toBe(3);
  });
});
