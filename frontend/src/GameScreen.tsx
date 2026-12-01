import { useCallback, useRef, useState } from "react";
import {
  blindHandDeclarerPoints,
  buildOthers,
  declarerPoints,
  findDeclarer,
} from "./handLogic";
import { postHand, fetchGame, skipHand, penalize, undoLastHand } from "./api";
import type { FormEvent } from "react";
import { drowHand } from "./historyRows";
import type { Game } from "./types";
import { useInitialLoad } from "./useInitialLoad";
import { isBlindHandAllowed } from "./blindHand";
type GameScreenProps = {
  gameId: number;
  game_number?: number;
  onNewGame: () => void;
};

function GameScreen({ gameId, onNewGame, game_number }: GameScreenProps) {
  const [error, setError] = useState<string | null>(null);
  const [blind, setBlind] = useState(false);
  const request = useCallback(() => fetchGame(gameId), [gameId]);
  const clearError = useCallback(() => setError(null), []);
  const {
    data: game,
    setData: setGame,
    error: loadError,
    networkError,
    slow,
    retry,
  } = useInitialLoad<Game>(
    request,
    "Nu s-a putut încărca partida",
    true,
    clearError,
  );
  const [points, setPoints] = useState<Record<string, string>>({});
  const [value, setValue] = useState("");
  const [noTricks, setNoTricks] = useState<string[]>([]);
  const [askingPlayer, setAskingPlayer] = useState<string | null>(null);
  const [takePoints, setTakePoints] = useState(false);
  const valueInputRef = useRef<HTMLInputElement>(null);

  if (game === null) {
    return (
      <main className="app-shell setup-screen status-screen">
        <header className="screen-heading">
          <p className="eyebrow">Ține scorul la masă</p>
          <h1>Scor Belot</h1>
        </header>
        <section
          className="setup-card status-card"
          aria-label={
            loadError ? "Partida nu este disponibilă" : "Se încarcă partida"
          }
        >
          {loadError ? (
            <>
              <span
                className="status-icon status-icon-error"
                aria-hidden="true"
              >
                !
              </span>
              <h2>Nu s-a putut încărca partida</h2>
              <p className="form-error status-error" role="alert">
                {loadError}
              </p>
              {networkError && (
                <button
                  type="button"
                  className="button button-secondary start-button"
                  onClick={retry}
                >
                  Reîncearcă
                </button>
              )}
              <button
                type="button"
                className="button button-primary start-button"
                onClick={onNewGame}
              >
                Partidă nouă
              </button>
            </>
          ) : (
            <div role="status" aria-live="polite">
              <span className="loading-spinner" aria-hidden="true" />
              <h2>Se încarcă partida...</h2>
              <p className="status-description">
                Se pregătește foaia de scor pentru masa ta.
              </p>
              {slow && (
                <p className="status-description">
                  Se pornește serverul… prima deschidere poate dura până la un
                  minut.
                </p>
              )}
            </div>
          )}
        </section>
      </main>
    );
  }
  function takeTheRest(name: string) {
    if (emptyCount !== 2 || points[name]) return;
    const sum = Object.entries(points)
      .filter(([player]) => player !== name)
      .reduce((total, [, v]) => total + (parseInt(v, 10) || 0), 0);
    const rest = Math.max((parseInt(value, 10) || 0) - sum, 0);

    const newPoints = { ...points, [name]: String(rest) };
    setPoints(newPoints);
    setTakePoints(true);
  }
  function placeholderFor(name: string) {
    if (declarer !== name) return name;
    if (declarerScore === null || Number.isNaN(declarerScore)) return name;
    if (takePoints) return "BT";
    if (name === declarer && isBolted(declarer)) return "BT";

    return declarerScore.toString();
  }
  function toggleNoTrick(name: string) {
    if (noTricks.includes(name)) {
      setNoTricks(noTricks.filter((n) => n !== name));
      setPoints({ ...points, [name]: "" });
    } else {
      setNoTricks([...noTricks, name]);
      setPoints({ ...points, [name]: "0" });
    }
  }
  async function handleSkip() {
    const response = await skipHand(gameId);
    const data = await response.json();
    if (!response.ok) {
      setError(data.detail);
    } else {
      setError(null);
      setGame(data);
    }
  }
  async function handlePenalize(player: string) {
    const response = await penalize(gameId, player);
    const data = await response.json();
    if (!response.ok) {
      setError(data.detail);
    } else {
      setError(null);
      setGame(data);
    }
  }
  async function handleUndo() {
    const response = await undoLastHand(gameId);
    const data = await response.json();
    if (!response.ok) {
      setError(data.detail);
    } else {
      setError(null);
      setGame(data);
    }
  }
  function isBolted(declarer: string): boolean {
    const otherPoints = names
      .filter((name) => name !== declarer)
      .map((name) => parseInt(points[name] || "0", 10));

    const declarerScore = declarerPoints(value, points, declarer);

    if (declarerScore === null || Number.isNaN(declarerScore)) {
      return false;
    }
    const maxPoints = Math.max(...otherPoints);
    return maxPoints > declarerScore;
  }
  function answerYes() {
    if (askingPlayer) {
      sendHand(askingPlayer, noTricks);
      setAskingPlayer(null);
    }
  }
  function answerNo() {
    if (askingPlayer) {
      sendHand(askingPlayer, [...noTricks, askingPlayer]);
      setAskingPlayer(null);
    }
  }
  function isCycleEnd(index: number, playerCount: number) {
    if (playerCount === 2) {
      playerCount = 4;
    }
    if ((index + 1) % playerCount === 0) {
      return true;
    }
    return false;
  }
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    submitHand(declarer);
    valueInputRef.current?.focus();
  }
  async function sendHand(declarer: string, noTricksList: string[]) {
    const others = buildOthers(names, points, declarer);
    const response = await postHand(
      gameId,
      value,
      declarer,
      noTricksList,
      others,
      blind && blindAllowed,
    );
    const data = await response.json();
    if (!response.ok) {
      setError(data.detail);
    } else {
      setError(null);
      setGame(data);
      setValue("");
      setNoTricks([]);
      setPoints({});
      setTakePoints(false);
      setBlind(false);
    }
  }
  async function submitHand(declarer: string | null) {
    if (!declarer) {
      setError("Nu a fost identificat jucătorul care a jucat");
      return;
    }
    if (!game) {
      setError("Partida nu este încărcată");
      return;
    }
    const declarerScore = declarerPoints(value, points, declarer);
    if (declarerScore === 0 && !takePoints) {
      setAskingPlayer(declarer);
      return;
    } else {
      sendHand(declarer, noTricks);
    }
  }
  const names = game.players.map((player) => player.name);
  const blindAllowed = isBlindHandAllowed(game);
  const emptyCount = names.filter((n) => !points[n]).length;
  const declarer = findDeclarer(names, points);
  const dealer = names[game.history.length % names.length];
  let declarerScore = declarer ? declarerPoints(value, points, declarer) : null;
  if (blind) {
    declarerScore = declarer
      ? blindHandDeclarerPoints(value, points, declarer)
      : null;
  }
  return (
    <main className="app-shell game-screen">
      <header className="game-heading">
        <button
          className="button button-secondary"
          type="button"
          onClick={onNewGame}
        >
          ← Înapoi la masă
        </button>
        <div>
          <p className="eyebrow">Partida curentă</p>
          {game_number !== undefined && <h1>Partida {game_number}</h1>}
        </div>
      </header>
      <form onSubmit={handleSubmit}>
        <div className="score-sheet-wrap">
          <table className="score-sheet">
            <thead>
              <tr>
                {game.players.map((player) => (
                  <th key={player.name} scope="col">
                    <span className="player-name">{player.name}</span>
                    <small className="bolt-count">BT: {player.bolts}</small>
                  </th>
                ))}
                <th scope="col" className="hand-column">
                  Joaca
                </th>
              </tr>
            </thead>
            <tbody>
              {game.history.map((hand, index) =>
                drowHand(hand, index, names, isCycleEnd(index, names.length)),
              )}
              {game.winner ? (
                <>
                  <tr>
                    <td
                      className="winner-cell"
                      colSpan={game.players.length + 1}
                    >
                      Câștigător: {game.winner.name}
                    </td>
                  </tr>
                  <tr>
                    <td
                      className="new-game-cell"
                      colSpan={game.players.length + 1}
                    >
                      <div className="button-row">
                        <button
                          className="button button-secondary"
                          type="button"
                          onClick={onNewGame}
                        >
                          Înapoi la masă
                        </button>
                        <button
                          className="button button-secondary undo-hand-button"
                          type="button"
                          onClick={handleUndo}
                        >
                          Anulează ultima mână
                        </button>
                      </div>
                    </td>
                  </tr>
                </>
              ) : (
                <tr className="entry-row">
                  {game.players.map((player) => (
                    <td
                      className={
                        noTricks.includes(player.name)
                          ? "no-tricks-cell"
                          : undefined
                      }
                      key={player.name}
                    >
                      <div className="player-entry">
                        <input
                          className="score-input"
                          aria-label={`Scor ${player.name}`}
                          type="number"
                          inputMode="numeric"
                          value={
                            noTricks.includes(player.name)
                              ? "-10"
                              : points[player.name] || ""
                          }
                          disabled={noTricks.includes(player.name)}
                          onChange={(e) =>
                            setPoints({
                              ...points,
                              [player.name]: e.target.value,
                            })
                          }
                          placeholder={placeholderFor(player.name)}
                        />
                        <div className="player-controls">
                          <button
                            className="button no-tricks-button"
                            type="button"
                            aria-pressed={noTricks.includes(player.name)}
                            aria-label={
                              noTricks.includes(player.name)
                                ? `Anulează marcarea lui ${player.name} fără nicio levată`
                                : `Marchează ${player.name} fără nicio levată`
                            }
                            onClick={() => toggleNoTrick(player.name)}
                          >
                            -10
                          </button>
                          <button
                            className="button penalty-button"
                            type="button"
                            aria-label="Penalizare"
                            title="Penalizare"
                            onClick={() => handlePenalize(player.name)}
                          >
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="currentColor"
                              aria-hidden="true"
                              focusable="false"
                            >
                              <rect
                                x="5"
                                y="3"
                                width="14"
                                height="18"
                                rx="2"
                                transform="rotate(12 12 12)"
                              />
                            </svg>
                          </button>
                          <button
                            type="button"
                            className="button rest-button"
                            aria-label="Ia restul punctelor"
                            title="Ia restul punctelor"
                            disabled={emptyCount !== 2 || !!points[player.name]}
                            onClick={() => takeTheRest(player.name)}
                          >
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                              focusable="false"
                            >
                              <path d="M18 5H6l7 7-7 7h12" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </td>
                  ))}
                  <td className="hand-entry-cell">
                    <input
                      className="score-input hand-input"
                      ref={valueInputRef}
                      aria-label="Valoarea mâinii"
                      autoFocus
                      type="number"
                      inputMode="numeric"
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {!game.winner && (
          <p className="dealer-label">
            Împarte: <strong>{dealer}</strong>
          </p>
        )}
        {!game.winner && (
          <div className="game-actions">
            <button
              className="button button-primary submit-button"
              type="submit"
            >
              Înregistrează mâna
            </button>
            {blindAllowed && (
              <label className="blind-toggle">
                <input
                  type="checkbox"
                  checked={blind}
                  onChange={(e) => setBlind(e.target.checked)}
                />
                Blind
              </label>
            )}
            <button
              className="button button-secondary skip-button"
              type="button"
              aria-label="Treci peste mână"
              onClick={handleSkip}
            >
              Pas
            </button>
            <button
              className="button button-secondary undo-hand-button"
              type="button"
              onClick={handleUndo}
            >
              Anulează ultima mână
            </button>
          </div>
        )}
      </form>
      {askingPlayer !== null && (
        <div className="dialog-backdrop">
          <section
            className="confirm-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="no-tricks-question"
          >
            <p id="no-tricks-question">{askingPlayer} a luat ceva?</p>
            <div className="dialog-actions">
              <button
                className="button button-primary"
                type="button"
                onClick={answerYes}
              >
                Da
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={answerNo}
              >
                Nu
              </button>
            </div>
          </section>
        </div>
      )}
      {error && <p className="form-error game-error">{error}</p>}
    </main>
  );
}

export default GameScreen;
