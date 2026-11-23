import { expect, it } from "vitest";
import { isBlindHandAllowed } from "./blindHand";
import type { Game } from "./types";

function makeGame(scores: number[], winner: Game["winner"] = null): Game {
  return {
    players: scores.map((score, index) => ({
      name: `P${index}`,
      score,
      bolts: 0,
    })),
    target: 101,
    winner,
    history: [],
  };
}

it("allows blind with two players, one over 50 and a gap of 20", () => {
  expect(isBlindHandAllowed(makeGame([70, 50]))).toBe(true);
});

it("rejects blind with more than two players", () => {
  expect(isBlindHandAllowed(makeGame([70, 20, 10]))).toBe(false);
});

it("rejects blind when nobody is over 50", () => {
  expect(isBlindHandAllowed(makeGame([50, 10]))).toBe(false);
});

it("rejects blind when the gap is below 20", () => {
  expect(isBlindHandAllowed(makeGame([70, 55]))).toBe(false);
});

it("rejects blind after the game has a winner", () => {
  const winner = { name: "P0", score: 110, bolts: 0 };
  expect(isBlindHandAllowed(makeGame([110, 20], winner))).toBe(false);
});
