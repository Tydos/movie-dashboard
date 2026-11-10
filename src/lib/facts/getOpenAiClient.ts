// Builds the OpenAI client on first use, and throws MissingKeyError when there is no key.
import OpenAI from "openai";
import { MissingKeyError } from "@/lib/facts/MissingKeyError";

let client: OpenAI | null = null;

export function getOpenAiClient(): OpenAI {
  if (!process.env.OPENAI_API_KEY) {
    throw new MissingKeyError();
  }
  if (!client) {
    client = new OpenAI({ timeout: 10_000, maxRetries: 3 });
  }
  return client;
}
