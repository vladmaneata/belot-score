// "#party-2" or "#party-2/game-5" -> 2
export function parsePartyId(hash: string): number | null {
  const match = hash.match(/^#party-(\d+)(\/game-\d+)?$/);
  return match ? Number(match[1]) : null;
}

// "#party-2/game-5" -> 5; "#party-2" -> null
export function parseGameId(hash: string): number | null {
  const match = hash.match(/^#party-\d+\/game-(\d+)$/);
  return match ? Number(match[1]) : null;
}

// Build the hash for a screen
export function partyHash(partyId: number): string {
  return `party-${partyId}`;
}

export function gameHash(partyId: number, gameId: number): string {
  return `party-${partyId}/game-${gameId}`;
}
