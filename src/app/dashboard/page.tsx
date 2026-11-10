// Dashboard page: shows the user's profile, favorite movie and a fun fact.
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/auth";
import { FavoriteMovieCard } from "@/components/FavoriteMovieCard";
import { FunFactSection } from "@/components/FunFactSection";
import { FunFactSkeleton } from "@/components/FunFactSkeleton";
import { LogoutButton } from "@/components/LogoutButton";
import { ProfileCard } from "@/components/ProfileCard";
import { prisma } from "@/lib/db/prisma";

export default async function DashboardPage() {
  // Send visitors who are not logged in to the login page.
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  // Send users who have not picked a favorite movie to onboarding.
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user || !user.favoriteMovie) {
    redirect("/onboarding");
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-12">
      <header className="flex items-center justify-between gap-4">
        <ProfileCard name={user.name} email={user.email ?? ""} photoUrl={user.image} />
        <LogoutButton />
      </header>
      <FavoriteMovieCard movie={user.favoriteMovie} />
      {/* The fact may wait on OpenAI, so the rest of the page shows first. */}
      <Suspense fallback={<FunFactSkeleton />}>
        <FunFactSection userId={user.id} movie={user.favoriteMovie} />
      </Suspense>
    </main>
  );
}
