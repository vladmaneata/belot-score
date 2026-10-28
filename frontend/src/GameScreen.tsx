import { useEffect, useState } from "react";
import { declarerPoints, findDeclarer } from "./handLogic";

type GameScreenProps = {
  gameId: number;
};
type Player = {
  name: string;
  score: number;
  bolts: number;
};

type Game = {
  players: Player[];
  target: number;
  winner: Player | null;
};

function GameScreen({ gameId }: GameScreenProps) {
  const [game, setGame] = useState<Game | null>(null);
  const [points, setPoints] = useState<Record<string, string>>({});
  const [value, setValue] = useState("");
  const [noTricks, setNoTricks] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadGame() {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/games/${gameId}`,
      );
      setGame(await response.json());
    }
    loadGame();
  }, [gameId]);
  if (game === null) {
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
  async function submitHand(declarer: string | null) {
    if (!declarer) {
      setError("No declarer found");
      return;
    }
    if (!game) {
      setError("Game not loaded");
      return;
    }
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
          no_tricks: noTricks,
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
  const names = game.players.map((player) => player.name);
  const declarer = findDeclarer(names, points);
  const declarerScore = declarer
    ? declarerPoints(value, points, declarer)
    : null;
  return (
    <div>
      <h2>Game {gameId}</h2>
      <table>
        <thead>
          <tr>
            <th>Player</th>
            <th>Score</th>
            <th>Bolts</th>
          </tr>
        </thead>
        <tbody>
          {game.players.map((player) => (
            <tr key={player.name}>
              <td>{player.name}</td>
              <td>{player.score}</td>
              <td>{player.bolts}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div>
        <label>
          Joaca
          <input
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
      </div>
      <div>
        {game.players.map((player) => (
          <div key={player.name}>
            <label>
              {player.name}
              <input
                type="number"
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
                  declarer === player.name ? declarerScore?.toString() : ""
                }
              />
            </label>
            <button type="button" onClick={() => toggleNoTrick(player.name)}>
              {noTricks.includes(player.name) ? "Undo No Tricks" : "No Tricks"}
            </button>
          </div>
        ))}
      </div>
      {error && <div style={{ color: "red" }}>{error}</div>}
      <button type="button" onClick={() => submitHand(declarer)}>
        Submit Hand
      </button>
    </div>
  );
}

export default GameScreen;
