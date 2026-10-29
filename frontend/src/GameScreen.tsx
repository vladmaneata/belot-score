import { useEffect, useState } from "react";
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
    <div>
      <h2>Game {gameId}</h2>
      <form onSubmit={handleSubmit}>
        <table>
          <thead>
            <tr>
              {game.players.map((player) => (
                <th key={player.name}>
                  {player.name}
                  <br />
                  <small>BT: {player.bolts}</small>
                </th>
              ))}
              <th>Joaca</th>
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
                <td>
                  <strong>{hand.value}</strong>
                </td>
              </tr>
            ))}
            {game.winner ? (
              <>
                <tr>
                  <td colSpan={game.players.length + 2}>
                    Winner: {game.winner.name}
                  </td>
                </tr>
                <tr>
                  <td colSpan={game.players.length + 2}>
                    <button type="button" onClick={onNewGame}>
                      Partidă nouă
                    </button>
                  </td>
                </tr>
              </>
            ) : (
              <tr>
                {game.players.map((player) => (
                  <td key={player.name}>
                    <input
                      type="number"
                      style={{ width: "2rem" }}
                      value={
                        noTricks.includes(player.name)
                          ? "-10"
                          : points[player.name] || ""
                      }
                      disabled={noTricks.includes(player.name)}
                      onChange={(e) =>
                        setPoints({ ...points, [player.name]: e.target.value })
                      }
                      placeholder={
                        declarer === player.name
                          ? declarerScore?.toString()
                          : ""
                      }
                    />
                    <button
                      type="button"
                      onClick={() => toggleNoTrick(player.name)}
                    >
                      {noTricks.includes(player.name)
                        ? "Undo No Tricks"
                        : "No Tricks"}
                    </button>
                  </td>
                ))}
                <td>
                  <input
                    autoFocus
                    type="number"
                    style={{ width: "2rem" }}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                  />
                </td>
                <td>
                  <button type="submit">Submit Hand</button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </form>
      {askingPlayer !== null && (
        <div
          style={{ border: "1px solid", padding: "1rem", maxWidth: "16rem" }}
        >
          <p>{askingPlayer} a luat ceva?</p>
          <button type="button" onClick={answerYes}>
            Da
          </button>
          <button type="button" onClick={answerNo}>
            Nu
          </button>
        </div>
      )}
      {error && <p style={{ color: "red" }}>{error}</p>}
    </div>
  );
}

export default GameScreen;
