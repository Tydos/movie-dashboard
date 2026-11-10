// Tests the 60-second freshness rule.
import { describe, expect, it } from "vitest";
import { isFresh } from "@/lib/facts/factCache";

const now = new Date("2026-11-10T12:00:00Z");
const secondsAgo = (seconds: number) => new Date(now.getTime() - seconds * 1000);

describe("isFresh", () => {
  it("is fresh at 59 seconds", () => {
    expect(isFresh(secondsAgo(59), now)).toBe(true);
  });

  it("is stale at exactly 60 seconds", () => {
    expect(isFresh(secondsAgo(60), now)).toBe(false);
  });

  it("is stale at 61 seconds", () => {
    expect(isFresh(secondsAgo(61), now)).toBe(false);
  });
});
