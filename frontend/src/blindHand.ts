import type { Game } from "./types";

export function isBlindHandAllowed(game: Game): boolean {
  if (game.players.length !== 2) return false;
  if (game.winner) return false;

  const [first, second] = game.players;

  if (Math.max(first.score, second.score) <= 50) return false;
  if (Math.abs(first.score - second.score) < 20) return false;

  return true;
}
