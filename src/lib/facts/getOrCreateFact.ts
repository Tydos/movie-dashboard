// Returns the user's fact for a movie: cached if under 60s old, else newly generated.
import { prisma } from "@/lib/db/prisma";
import { generateFact } from "@/lib/facts/generateFact";
import { isFresh } from "@/lib/facts/factCache";
import { findLatestFact } from "@/lib/facts/findLatestFact";
import { isBadKeyError } from "@/lib/facts/isBadKeyError";
import type { FactResult } from "@/types";

const FRIENDLY_ERROR = "We couldn't get a fun fact right now. Please try again soon.";
const BAD_KEY_ERROR = "Fun facts are unavailable because of a setup problem. We are looking into it.";

export async function getOrCreateFact(userId: string, movie: string): Promise<FactResult> {
  try {
    return await generateInsideLock(userId, movie);
  } catch (error) {
    // The transaction itself failed (timeout, lock wait, database error): use any stored fact.
    console.error("getOrCreateFact: transaction failed", error);
    const stored = await findLatestFact(userId, movie);
    if (stored) {
      return { ok: true, text: stored.text, createdAt: stored.createdAt };
    }
    return { ok: false, message: FRIENDLY_ERROR };
  }
}

async function generateInsideLock(userId: string, movie: string): Promise<FactResult> {
  return prisma.$transaction(
    async (tx) => {
      // Lock per user + movie so a second tab waits here until the first one finishes.
      const lockKey = `${userId}:${movie}`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

      const latest = await findLatestFact(userId, movie, tx);

      // Cache hit: no OpenAI call.
      if (latest && isFresh(latest.createdAt)) {
        return { ok: true, text: latest.text, createdAt: latest.createdAt };
      }

      // Cache miss: generate, save, return.
      try {
        const text = await generateFact(movie);
        const saved = await tx.movieFact.create({ data: { userId, movie, text } });
        return { ok: true, text: saved.text, createdAt: saved.createdAt };
      } catch (error) {
        const badKey = isBadKeyError(error);
        if (badKey) {
          console.error("getOrCreateFact: OpenAI rejected the API key. Check OPENAI_API_KEY.");
        } else {
          console.error("getOrCreateFact: OpenAI failed", error);
        }

        // A stale fact is better than no fact.
        if (latest) {
          return { ok: true, text: latest.text, createdAt: latest.createdAt };
        }
        return { ok: false, message: badKey ? BAD_KEY_ERROR : FRIENDLY_ERROR };
      }
    },
    { timeout: 25_000 },
  );
}
