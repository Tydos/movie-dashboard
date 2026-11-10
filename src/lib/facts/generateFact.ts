// Asks OpenAI for one short fun fact about a movie. Throws on any failure.
import { getOpenAiClient } from "@/lib/facts/getOpenAiClient";

export async function generateFact(movie: string): Promise<string> {
  const response = await getOpenAiClient().chat.completions.create({
    model: "gpt-4o",
    max_tokens: 150,
    messages: [
      {
        role: "system",
        content: "Share one true, short fun fact about a movie. Reply with only the fact.",
      },
      {
        role: "user",
        content: `Movie: ${movie}`,
      },
    ],
  });

  const fact = response.choices[0]?.message?.content?.trim();
  if (!fact) {
    throw new Error("OpenAI returned an empty fact");
  }
  return fact;
}
