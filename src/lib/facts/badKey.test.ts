// Tests that a rejected OpenAI key (401) is detected and gets its own message.
import OpenAI from "openai";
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
import { isBadKeyError } from "@/lib/facts/isBadKeyError";

function makeAuthError() {
  return new OpenAI.AuthenticationError(401, { message: "bad key" }, "bad key", new Headers());
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("bad OpenAI key", () => {
  it("is detected for a 401 and not for other errors", () => {
    expect(isBadKeyError(makeAuthError())).toBe(true);
    expect(isBadKeyError(new Error("timeout"))).toBe(false);
  });

  it("shows the setup message when nothing is stored", async () => {
    vi.mocked(findLatestFact).mockResolvedValue(null);
    vi.mocked(generateFact).mockRejectedValue(makeAuthError());

    const result = await getOrCreateFact("user-1", "Alien");

    expect(result).toMatchObject({ ok: false, message: expect.stringContaining("setup problem") });
  });

  it("still shows the stored fact when a stale one exists", async () => {
    const staleFact = { text: "old fact", createdAt: new Date(Date.now() - 120_000) };
    vi.mocked(findLatestFact).mockResolvedValue(staleFact as never);
    vi.mocked(generateFact).mockRejectedValue(makeAuthError());

    const result = await getOrCreateFact("user-1", "Alien");

    expect(result).toMatchObject({ ok: true, text: "old fact" });
  });
});
