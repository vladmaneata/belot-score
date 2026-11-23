const API_URL = import.meta.env.VITE_API_URL;

export function createParty(players: string[]) {
  return fetch(`${API_URL}/parties`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ players }),
  });
}
export function fetchParties() {
  return fetch(`${API_URL}/parties`);
}

export function fetchParty(partyId: number) {
  return fetch(`${API_URL}/parties/${partyId}`);
}
export function postHand(
  gameId: number,
  value: string,
  declarer: string,
  noTricks: string[],
  others: Record<string, number>,
  blind = false,
) {
  const path = blind ? "blind-hands" : "hands";
  return fetch(`${API_URL}/games/${gameId}/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      value: Number(value),
      declarer,
      no_tricks: noTricks,
      others,
    }),
  });
}

export function fetchGame(gameId: number) {
  return fetch(`${API_URL}/games/${gameId}`);
}

export function skipHand(gameId: number) {
  return fetch(`${API_URL}/games/${gameId}/skip`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
  });
}

export function penalize(gameId: number, player: string) {
  return fetch(`${API_URL}/games/${gameId}/penalize`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ penalized_player: player }),
  });
}

export function undoLastHand(gameId: number) {
  return fetch(`${API_URL}/games/${gameId}/undo`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
  });
}

export function createPartyGame(partyId: number) {
  return fetch(`${API_URL}/parties/${partyId}/games`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
  });
}

export function deleteGame(gameId: number) {
  return fetch(`${API_URL}/games/${gameId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
  });
}

export function deleteParty(partyId: number) {
  return fetch(`${API_URL}/parties/${partyId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
  });
}
