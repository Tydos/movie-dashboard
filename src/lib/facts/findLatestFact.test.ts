// Tests that fact lookups are always scoped to one user.
import { expect, it, vi } from "vitest";

vi.mock("@/lib/db/prisma", () => ({ prisma: {} }));

import { findLatestFact } from "@/lib/facts/findLatestFact";

it("only queries facts that belong to the given user", async () => {
  const findFirst = vi.fn().mockResolvedValue(null);

  await findLatestFact("user-A", "Alien", { movieFact: { findFirst } } as never);

  expect(findFirst).toHaveBeenCalledWith(
    expect.objectContaining({ where: { userId: "user-A", movie: "Alien" } }),
  );
});
