// GET /api/fact: returns the logged-in user's fun fact for their favorite movie.
import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import { getOrCreateFact } from "@/lib/facts/getOrCreateFact";

export async function GET() {
  // The user always comes from the session, never from the request.
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Not signed in" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { favoriteMovie: true },
  });
  if (!user?.favoriteMovie) {
    return Response.json({ error: "No favorite movie set" }, { status: 404 });
  }

  const result = await getOrCreateFact(session.user.id, user.favoriteMovie);
  if (!result.ok) {
    return Response.json({ error: result.message }, { status: 503 });
  }

  return Response.json({ fact: result.text, createdAt: result.createdAt });
}
