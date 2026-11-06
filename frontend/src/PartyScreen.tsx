import { useState, useEffect } from "react";
import type { PartyGames } from "./types";
import { fetchParty, createPartyGame } from "./api";

type PartyScreenProps = {
  partyId: number;
  onOpenGame: (gameId: number) => void;
  onBack: () => void;
};

function PartyScreen(props: PartyScreenProps) {
  const [partyGames, setPartyGames] = useState<PartyGames | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  useEffect(() => {
    async function loadPartyGames() {
      setLoadError(null);
      const response = await fetchParty(props.partyId);
      if (response.ok) {
        const data: PartyGames = await response.json();
        setPartyGames(data);
        setLoadError(null);
      } else {
        setLoadError("Failed to load party games");
      }
    }
    loadPartyGames();
  }, [props.partyId]);

  async function loadGame(gameId?: number) {
    if (gameId !== undefined) {
      props.onOpenGame(gameId);
      return;
    }
    const response = await createPartyGame(props.partyId);
    if (response.ok) {
      const data = await response.json();
      props.onOpenGame(data.game_id);
    } else {
      setLoadError("Failed to create new game");
    }
  }

  const games = partyGames?.games ?? [];
  if (loadError) {
    return <p>{loadError}</p>;
  }
  return (
    <main>
      <header>
        <button type="button" onClick={props.onBack}>
          ← Mese
        </button>
        <h1>{partyGames ? partyGames.players.join(" · ") : "Loading..."}</h1>
      </header>

      <button type="button" onClick={() => loadGame()}>
        Joaca Noua
      </button>

      <ul>
        {games.map((game, index) => (
          <li key={game.game_id}>
            <button
              type="button"
              onClick={() => props.onOpenGame(game.game_id)}
            >
              <span>Partida {index + 1}</span>
              <small>
                {game.winner ? `Câștigă: ${game.winner}` : "În desfășurare"}
              </small>
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}

export default PartyScreen;
