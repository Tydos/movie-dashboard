// Tests getOrCreateFact: cache hit, cache miss, and both OpenAI failure paths.
import { beforeEach, describe, expect, it, vi } from "vitest";

const tx = { $executeRaw: vi.fn(), movieFact: { create: vi.fn() } };

vi.mock("@/lib/db/prisma", () => ({
  prisma: { $transaction: (run: (client: typeof tx) => unknown) => run(tx) },
}));
vi.mock("@/lib/facts/findLatestFact", () => ({ findLatestFact: vi.fn() }));
vi.mock("@/lib/facts/generateFact", () => ({ generateFact: vi.fn() }));

import { findLatestFact } from "@/lib/facts/findLatestFact";
import { generateFact } from "@/lib/facts/generateFact";
import { getOrCreateFact } from "@/lib/facts/getOrCreateFact";

const freshFact = { text: "cached fact", createdAt: new Date() };
const staleFact = { text: "old fact", createdAt: new Date(Date.now() - 120_000) };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getOrCreateFact", () => {
  it("returns the cached fact and skips OpenAI when under 60 seconds old", async () => {
    vi.mocked(findLatestFact).mockResolvedValue(freshFact as never);

    const result = await getOrCreateFact("user-1", "Alien");

    expect(result).toMatchObject({ ok: true, text: "cached fact" });
    expect(generateFact).not.toHaveBeenCalled();
  });

  it("generates and saves a new fact when the cached one is stale", async () => {
    vi.mocked(findLatestFact).mockResolvedValue(staleFact as never);
    vi.mocked(generateFact).mockResolvedValue("new fact");
    tx.movieFact.create.mockResolvedValue({ text: "new fact", createdAt: new Date() });

    const result = await getOrCreateFact("user-1", "Alien");

    expect(result).toMatchObject({ ok: true, text: "new fact" });
    expect(tx.movieFact.create).toHaveBeenCalledOnce();
  });

  it("returns the stale fact when OpenAI fails", async () => {
    vi.mocked(findLatestFact).mockResolvedValue(staleFact as never);
    vi.mocked(generateFact).mockRejectedValue(new Error("timeout"));

    const result = await getOrCreateFact("user-1", "Alien");

    expect(result).toMatchObject({ ok: true, text: "old fact" });
  });

  it("returns a friendly error when OpenAI fails and nothing is stored", async () => {
    vi.mocked(findLatestFact).mockResolvedValue(null);
    vi.mocked(generateFact).mockRejectedValue(new Error("timeout"));

    const result = await getOrCreateFact("user-1", "Alien");

    expect(result.ok).toBe(false);
  });
});
