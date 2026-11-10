// Error thrown when OPENAI_API_KEY is not set, so callers can tell it apart from other failures.
export class MissingKeyError extends Error {
  constructor() {
    super("OPENAI_API_KEY is not set");
    this.name = "MissingKeyError";
  }
}
