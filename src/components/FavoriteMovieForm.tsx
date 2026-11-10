// Form that asks for the user's favorite movie and saves it through a server action.
import { MOVIE_MAX_LENGTH, MOVIE_MIN_LENGTH } from "@/lib/movies/movieRules";
import { saveFavoriteMovie } from "@/lib/movies/saveFavoriteMovie";

export function FavoriteMovieForm() {
  return (
    <form action={saveFavoriteMovie} className="flex flex-col gap-4">
      <label htmlFor="movie" className="text-sm font-medium">
        Favorite movie
      </label>
      <input
        id="movie"
        name="movie"
        type="text"
        required
        minLength={MOVIE_MIN_LENGTH}
        maxLength={MOVIE_MAX_LENGTH}
        placeholder="e.g. The Matrix"
        className="rounded-lg border border-zinc-300 bg-background px-4 py-3 outline-none focus:border-zinc-500 dark:border-zinc-700"
      />
      <button
        type="submit"
        className="rounded-full bg-foreground px-6 py-3 font-medium text-background transition-opacity hover:opacity-85"
      >
        Save and continue
      </button>
    </form>
  );
}
