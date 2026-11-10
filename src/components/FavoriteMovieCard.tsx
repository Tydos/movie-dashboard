// Shows the user's saved favorite movie.
import type { FavoriteMovieCardProps } from "@/types";

export function FavoriteMovieCard({ movie }: FavoriteMovieCardProps) {
  return (
    <section className="rounded-2xl border border-zinc-200 p-6 dark:border-zinc-800">
      <h2 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
        Favorite movie
      </h2>
      <p className="mt-2 text-2xl font-semibold">{movie}</p>
    </section>
  );
}
