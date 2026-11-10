// Server component that fetches the fun fact (may call OpenAI) and shows it in the card.
import { FunFactCard } from "@/components/FunFactCard";
import { getOrCreateFact } from "@/lib/facts/getOrCreateFact";
import type { FunFactSectionProps } from "@/types";

export async function FunFactSection({ userId, movie }: FunFactSectionProps) {
  // Reuse a fact under 60 seconds old, otherwise generate a new one.
  const factResult = await getOrCreateFact(userId, movie);
  return <FunFactCard result={factResult} />;
}
