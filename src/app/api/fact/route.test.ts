// Tests GET /api/fact: signed-out users are rejected and only the session user's facts are read.
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db/prisma", () => ({
  prisma: { user: { findUnique: vi.fn() } },
}));
vi.mock("@/lib/facts/getOrCreateFact", () => ({ getOrCreateFact: vi.fn() }));

import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import { getOrCreateFact } from "@/lib/facts/getOrCreateFact";
import { GET } from "@/app/api/fact/route";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/fact", () => {
  it("returns 401 and never reads facts when signed out", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);

    const response = await GET();

    expect(response.status).toBe(401);
    expect(getOrCreateFact).not.toHaveBeenCalled();
  });

  it("only fetches facts for the signed-in user", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "user-A" } } as never);
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ favoriteMovie: "Alien" } as never);
    vi.mocked(getOrCreateFact).mockResolvedValue({
      ok: true,
      text: "a fact",
      createdAt: new Date(),
    });

    const response = await GET();

    expect(response.status).toBe(200);
    expect(getOrCreateFact).toHaveBeenCalledWith("user-A", "Alien");
  });

  it("returns 503 when no fact can be produced", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "user-A" } } as never);
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ favoriteMovie: "Alien" } as never);
    vi.mocked(getOrCreateFact).mockResolvedValue({ ok: false, message: "try again" });

    const response = await GET();

    expect(response.status).toBe(503);
  });
});
