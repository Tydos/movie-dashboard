// Fake user data for building the UI before login and the database are wired up.
import type { DashboardUser } from "@/types";

// Name and photo are null on purpose so the fallback UI is visible.
export const placeholderUser: DashboardUser = {
  name: null,
  email: "someone@example.com",
  photoUrl: null,
  favoriteMovie: "Spirited Away",
};

export const placeholderFact =
  "Fun facts will appear here once the OpenAI call is connected.";
