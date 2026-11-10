"use server";
// Server action: saves the logged-in user's favorite movie, then opens the dashboard.
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { MOVIE_MAX_LENGTH, MOVIE_MIN_LENGTH } from "@/lib/movies/movieRules";
import { prisma } from "@/lib/db/prisma";

export async function saveFavoriteMovie(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const movie = String(formData.get("movie") ?? "").trim();
  const isValid = movie.length >= MOVIE_MIN_LENGTH && movie.length <= MOVIE_MAX_LENGTH;
  if (!isValid) {
    redirect("/onboarding");
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: { favoriteMovie: movie },
  });

  redirect("/dashboard");
}
