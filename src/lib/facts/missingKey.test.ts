// Tests that a missing OPENAI_API_KEY throws MissingKeyError and counts as a bad-key error.
import { afterEach, describe, expect, it, vi } from "vitest";
import { getOpenAiClient } from "@/lib/facts/getOpenAiClient";
import { isBadKeyError } from "@/lib/facts/isBadKeyError";
import { MissingKeyError } from "@/lib/facts/MissingKeyError";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("missing OpenAI key", () => {
  it("throws MissingKeyError when the key is empty", () => {
    vi.stubEnv("OPENAI_API_KEY", "");

    expect(() => getOpenAiClient()).toThrow(MissingKeyError);
  });

  it("is treated as a bad-key error", () => {
    expect(isBadKeyError(new MissingKeyError())).toBe(true);
  });

  it("builds a client when a key is set", () => {
    vi.stubEnv("OPENAI_API_KEY", "sk-test");

    expect(() => getOpenAiClient()).not.toThrow();
  });
});
