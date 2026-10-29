import { describe, expect, it } from "vitest";
import { parseGameId } from "./gameUrl";

describe("parseGameId", () => {
  it("returns the game id from the hash", () => {
    expect(parseGameId("#game-123")).toBe(123);
  });

  it("returns null if the hash does not contain a game id", () => {
    expect(parseGameId("")).toBeNull();
    expect(parseGameId("#game-")).toBeNull();
    expect(parseGameId("other-123")).toBeNull();
    expect(parseGameId("#game-abc")).toBeNull();
    expect(parseGameId("#game-8abc")).toBe(null);
    expect(parseGameId("x#game-8abc")).toBeNull();
  });
});
