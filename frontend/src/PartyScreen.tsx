import { useState, useCallback } from "react";
import type { PartyGames } from "./types";
import { fetchParty, createPartyGame, deleteGame } from "./api";
import { useInitialLoad } from "./useInitialLoad";
import { countScore } from "./CountPartyScore";

type PartyScreenProps = {
  partyId: number;
  onOpenGame: (gameId: number, game_number: number) => void;
  onBack: () => void;
};

function PartyScreen(props: PartyScreenProps) {
  const request = useCallback(() => fetchParty(props.partyId), [props.partyId]);
  const {
    data: partyGames,
    setData: setPartyGames,
    error: initialError,
    networkError,
    slow,
    retry,
  } = useInitialLoad<PartyGames>(
    request,
    "Nu s-au putut încărca partidele mesei",
  );
  const [loadError, setLoadError] = useState<string | null>(null);

  async function loadGame(game_number: number, gameId?: number) {
    if (gameId !== undefined) {
      props.onOpenGame(gameId, 1);
      return;
    }
    const response = await createPartyGame(props.partyId);
    if (response.ok) {
      const data = await response.json();
      props.onOpenGame(data.game_id, game_number);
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
  const scores = countScore({ partyGames });
  const games = partyGames?.games ?? [];
  if (loadError || initialError) {
    return (
      <main className="app-shell setup-screen status-screen">
        <section className="setup-card status-card">
          <p className="form-error status-error" role="alert">
            {loadError || initialError}
          </p>
          {networkError && (
            <button
              className="button button-primary start-button"
              type="button"
              onClick={retry}
            >
              Reîncearcă
            </button>
          )}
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
        <h1>
          {scores
            ? Object.entries(scores)
                .map(([name, score]) => `${name}: ${score}`)
                .join(" · ")
            : "Se încarcă..."}
        </h1>
      </header>

      <section className="setup-card party-games-card">
        {!partyGames && (
          <div role="status">
            <span className="loading-spinner" aria-hidden="true" />
            {slow && (
              <p className="status-description">
                Se pornește serverul… prima deschidere poate dura până la un
                minut.
              </p>
            )}
          </div>
        )}
        <button
          className="button button-primary start-button"
          type="button"
          onClick={() => loadGame(games.length + 1)}
        >
          Joaca nouă
        </button>

        <ul className="player-list party-list">
          {games.map((game, index) => (
            <li className="party-list-item" key={game.game_id}>
              <button
                className="button button-secondary party-row"
                type="button"
                onClick={() => props.onOpenGame(game.game_id, index + 1)}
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
