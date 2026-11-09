import { useState, useEffect } from "react";
import type { PartyGames } from "./types";
import { fetchParty, createPartyGame, deleteGame } from "./api";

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
        setLoadError("Nu s-au putut încărca partidele mesei");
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
      setLoadError("Nu s-a putut crea o partidă nouă");
    }
  }
  async function deleteSelectedGame(gameId: number) {
    const response = await deleteGame(gameId);
    if (!response.ok) {
      setLoadError("Nu s-a putut șterge partida");
      return;
    }
    setPartyGames((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        games: prev.games.filter((g) => g.game_id !== gameId),
      };
    });
  }

  const games = partyGames?.games ?? [];
  if (loadError) {
    return (
      <main className="app-shell setup-screen status-screen">
        <section className="setup-card status-card">
          <p className="form-error status-error" role="alert">
            {loadError}
          </p>
        </section>
      </main>
    );
  }
  return (
    <main className="app-shell party-screen">
      <header className="game-heading party-heading">
        <button
          className="button button-secondary"
          type="button"
          onClick={props.onBack}
        >
          ← Mese
        </button>
        <h1>{partyGames ? partyGames.players.join(" · ") : "Se încarcă..."}</h1>
      </header>

      <section className="setup-card party-games-card">
        <button
          className="button button-primary start-button"
          type="button"
          onClick={() => loadGame()}
        >
          Joaca nouă
        </button>

        <ul className="player-list party-list">
          {games.map((game, index) => (
            <li className="party-list-item" key={game.game_id}>
              <button
                className="button button-secondary party-row"
                type="button"
                onClick={() => props.onOpenGame(game.game_id)}
              >
                <span>Partida {index + 1}</span>
                <small>
                  {game.winner ? `Câștigă: ${game.winner}` : "În desfășurare"}
                </small>
              </button>
              <button
                className="button party-delete-button"
                type="button"
                aria-label={`Șterge partida ${index + 1}`}
                onClick={() => {
                  deleteSelectedGame(game.game_id);
                }}
              >
                Șterge
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

export default PartyScreen;
