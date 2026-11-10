// Decides whether a stored fact is still fresh enough to reuse (60-second window).
export const CACHE_SECONDS = 60;

export function isFresh(createdAt: Date, now: Date = new Date()): boolean {
  const ageInSeconds = (now.getTime() - createdAt.getTime()) / 1000;
  return ageInSeconds < CACHE_SECONDS;
}
