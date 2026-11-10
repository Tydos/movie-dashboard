// All shared and component prop types for the app live here.
import type { prisma } from "@/lib/db/prisma";

// Result of asking for a fun fact: the fact itself, or a friendly message.
export type FactResult =
  | { ok: true; text: string; createdAt: Date }
  | { ok: false; message: string };

// Accepts a transaction client so a fact read can run inside a lock.
export type FactDb = Pick<typeof prisma, "movieFact">;

// The user fields the dashboard shows.
export type DashboardUser = {
  name: string | null;
  email: string;
  photoUrl: string | null;
  favoriteMovie: string;
};

export type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export type FunFactCardProps = {
  result: FactResult;
};

export type FavoriteMovieCardProps = {
  movie: string;
};

export type ProfileCardProps = {
  name: string | null;
  email: string;
  photoUrl: string | null;
};

export type UserAvatarProps = {
  name: string | null;
  email: string;
  photoUrl: string | null;
};

export type FunFactSectionProps = {
  userId: string;
  movie: string;
};
