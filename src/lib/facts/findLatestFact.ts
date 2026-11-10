// Finds the newest stored fact for a user's movie, or null if there is none.
import { prisma } from "@/lib/db/prisma";
import type { FactDb } from "@/types";

export async function findLatestFact(userId: string, movie: string, db: FactDb = prisma) {
  return db.movieFact.findFirst({
    where: { userId, movie },
    orderBy: { createdAt: "desc" },
  });
}
