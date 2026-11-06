import { describe, expect, it } from "vitest";
import { parseGameId, parsePartyId, partyHash, gameHash } from "./gameUrl";

describe("parseGameId", () => {
  it("returns the game id from the hash", () => {
    expect(parseGameId("#party-2/game-123")).toBe(123);
  });

  it("returns null if the hash does not contain a game id", () => {
    expect(parseGameId("")).toBeNull();
    expect(parseGameId("#party-2/game-")).toBeNull();
    expect(parseGameId("other-123")).toBeNull();
    expect(parseGameId("#party-2/game-abc")).toBeNull();
    expect(parseGameId("#party-2/game-8abc")).toBe(null);
    expect(parseGameId("x#game-8abc")).toBeNull();
  });
});
describe("parsePartyId", () => {
  it("returns the party id from the hash", () => {
    expect(parsePartyId("#party-123")).toBe(123);
    expect(parsePartyId("#party-123/game-456")).toBe(123);
  });

  it("returns null if the hash does not contain a party id", () => {
    expect(parsePartyId("")).toBeNull();
    expect(parsePartyId("#party-")).toBeNull();
    expect(parsePartyId("other-123")).toBeNull();
    expect(parsePartyId("#party-abc")).toBeNull();
    expect(parsePartyId("#party-8abc")).toBeNull();
    expect(parsePartyId("x#party-8abc")).toBeNull();
  });
});
describe("partyHash", () => {
  it("returns the correct hash for a party", () => {
    expect(partyHash(123)).toBe("party-123");
  });
});

describe("gameHash", () => {
  it("returns the correct hash for a game", () => {
    expect(gameHash(123, 456)).toBe("party-123/game-456");
  });
});
