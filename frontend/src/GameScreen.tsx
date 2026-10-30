import { useEffect, useRef, useState } from "react";
import { declarerPoints, findDeclarer } from "./handLogic";
import type { FormEvent } from "react";

type GameScreenProps = {
  gameId: number;
  onNewGame: () => void;
};
type Player = {
  name: string;
  score: number;
  bolts: number;
};

type Game = {
  players: Player[];
  target: number;
  history: HandRecord[];
  winner: Player | null;
};

type HandRecord = {
  value: number;
  declarer: string;
  declarer_bolted: boolean;
  totals: Record<string, number>;
};

function GameScreen({ gameId, onNewGame }: GameScreenProps) {
  const [game, setGame] = useState<Game | null>(null);
  const [points, setPoints] = useState<Record<string, string>>({});
  const [value, setValue] = useState("");
  const [noTricks, setNoTricks] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [askingPlayer, setAskingPlayer] = useState<string | null>(null);
  const valueInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function loadGame() {
      setGame(null);
      setLoadError(null);
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/games/${gameId}`,
      );
      const data = await response.json();
      if (!response.ok) {
        setLoadError(data.detail);
      } else {
        setLoadError(null);
        setError(null);
        setGame(data);
      }
    }
    loadGame();
  }, [gameId]);
  if (game === null) {
    if (loadError) {
      return (
        <>
          <p style={{ color: "red" }}>{loadError}</p>
          <button
            type="button"
            style={{ marginTop: "1em", width: "10%", marginLeft: "45%" }}
            onClick={onNewGame}
          >
            Partidă nouă
          </button>
        </>
      );
    }
    return <p>Loading...</p>;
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
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    submitHand(declarer);
    valueInputRef.current?.focus();
  }
  async function sendHand(declarer: string, noTricksList: string[]) {
    const others: Record<string, number> = {};
    for (const name of names) {
      if (name !== declarer) {
        others[name] = Number(points[name]);
      }
    }
    const response = await fetch(
      `${import.meta.env.VITE_API_URL}/games/${gameId}/hands`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          value: Number(value),
          declarer: declarer,
          no_tricks: noTricksList,
          others: others,
        }),
      },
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
    }
  }
  async function submitHand(declarer: string | null) {
    if (!declarer) {
      setError("No declarer found");
      return;
    }
    if (!game) {
      setError("Game not loaded");
      return;
    }
    const declarerScore = declarerPoints(value, points, declarer);
    if (declarerScore === 0) {
      setAskingPlayer(declarer);
      return;
    } else {
      sendHand(declarer, noTricks);
    }
  }
  const names = game.players.map((player) => player.name);
  const declarer = findDeclarer(names, points);
  const declarerScore = declarer
    ? declarerPoints(value, points, declarer)
    : null;
  return (
    <main className="app-shell game-screen">
      <header className="game-heading">
        <div>
          <p className="eyebrow">Current game</p>
          <h1>Game {gameId}</h1>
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
              {game.history.map((hand, index) => (
                <tr key={index}>
                  {names.map((name) => (
                    <td key={name}>
                      {hand.declarer === name ? (
                        <strong>
                          {hand.declarer_bolted ? "BT" : hand.totals[name]}
                        </strong>
                      ) : (
                        hand.totals[name]
                      )}
                    </td>
                  ))}
                  <td className="hand-value">
                    <strong>{hand.value}</strong>
                  </td>
                </tr>
              ))}
              {game.winner ? (
                <>
                  <tr>
                    <td
                      className="winner-cell"
                      colSpan={game.players.length + 1}
                    >
                      Winner: {game.winner.name}
                    </td>
                  </tr>
                  <tr>
                    <td
                      className="new-game-cell"
                      colSpan={game.players.length + 1}
                    >
                      <button
                        className="button button-secondary"
                        type="button"
                        onClick={onNewGame}
                      >
                        Partidă nouă
                      </button>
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
                          aria-label={`${player.name} score`}
                          type="number"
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
                          placeholder={
                            declarer === player.name
                              ? declarerScore?.toString()
                              : ""
                          }
                        />
                        <button
                          className="button no-tricks-button"
                          type="button"
                          aria-label={
                            noTricks.includes(player.name)
                              ? `Undo No Tricks for ${player.name}`
                              : `Mark ${player.name} as No Tricks`
                          }
                          onClick={() => toggleNoTrick(player.name)}
                        >
                          {noTricks.includes(player.name) ? "Undo" : "-10"}
                        </button>
                      </div>
                    </td>
                  ))}
                  <td className="hand-entry-cell">
                    <input
                      className="score-input hand-input"
                      ref={valueInputRef}
                      aria-label="Hand value"
                      autoFocus
                      type="number"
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
          <button className="button button-primary submit-button" type="submit">
            Submit hand
          </button>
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
