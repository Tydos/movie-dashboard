// Tells whether an OpenAI error means the API key is missing or not accepted (HTTP 401).
import OpenAI from "openai";
import { MissingKeyError } from "@/lib/facts/MissingKeyError";

export function isBadKeyError(error: unknown): boolean {
  return error instanceof OpenAI.AuthenticationError || error instanceof MissingKeyError;
}
