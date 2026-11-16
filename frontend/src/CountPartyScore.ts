import type { PartyGames } from "./types";

export function countScore({
  partyGames,
}: {
  partyGames?: PartyGames | null;
}): Record<string, number> {
  const games = partyGames?.games ?? [];
  const players = partyGames?.players ?? [];
  const scores: Record<string, number> = {};

  for (const player of players) {
    scores[player] = 0;
  }
  for (const game of games) {
    if (game.winner) {
      scores[game.winner] = (scores[game.winner] ?? 0) + 1;
    }
  }
  return scores;
}
