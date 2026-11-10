// Onboarding page: asks a first-time user for their favorite movie.
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { FavoriteMovieForm } from "@/components/FavoriteMovieForm";
import { prisma } from "@/lib/db/prisma";

export default async function OnboardingPage() {
  // Send visitors who are not logged in to the login page.
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  // Send users who already picked a movie to the dashboard.
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { favoriteMovie: true },
  });
  if (user?.favoriteMovie) {
    redirect("/dashboard");
  }

  return (
    <main className="flex flex-1 items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 p-8 dark:border-zinc-800">
        <h1 className="text-2xl font-semibold tracking-tight">Welcome!</h1>
        <p className="mt-2 mb-6 text-zinc-600 dark:text-zinc-400">
          What is your favorite movie?
        </p>
        <FavoriteMovieForm />
      </div>
    </main>
  );
}
