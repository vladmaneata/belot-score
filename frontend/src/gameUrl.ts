export function parseGameId(hash: string): number | null {
  const match = hash.match(/^#game-(\d+)$/);
  if (match) {
    return parseInt(match[1], 10);
  }
  return null;
}
