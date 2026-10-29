import { useState, useEffect } from "react";
import GameScreen from "./GameScreen";
import { parseGameId } from "./gameUrl";

function App() {
  const [players, setPlayers] = useState<string[]>([]);
  const [gameId, setGameId] = useState<number | null>(
    parseGameId(window.location.hash),
  );
  const [seats, setSeats] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function handleHashChange() {
      console.log("hash changed:", window.location.hash);
      setGameId(parseGameId(window.location.hash));
    }
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  async function startGame() {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/games`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ players }),
    });
    const data = await response.json();
    if (response.ok) {
      setGameId(data.game_id);
      window.location.hash = `game-${data.game_id}`;
      setError(null);
    } else {
      setError(data.detail || "Failed to start game");
    }
  }

  function chooseTable(count: number) {
    setSeats(count);
    setError(null);
    if (count === 2) {
      setPlayers(["Noi", "Voi"]);
    } else {
      setPlayers(Array(count).fill(""));
    }
  }

  function updatePlayer(index: number, value: string) {
    setError(null);
    setPlayers(players.map((p, i) => (i === index ? value : p)));
  }

  function onNewGame() {
    setGameId(null);
    setSeats(null);
    setPlayers([]);
    window.location.hash = "";
  }

  let label = "No table selected";
  if (seats === 2) {
    label = "Selected a table with 2 teams";
  } else if (seats !== null) {
    label = `Selected a table with ${seats} seats`;
  }
  if (gameId !== null) {
    return <GameScreen gameId={gameId} onNewGame={onNewGame} />;
  }
  return (
    <div>
      <h1>Belot score</h1>
      <button onClick={() => chooseTable(3)}>Table with 3 seats</button>
      <button onClick={() => chooseTable(4)}>Table with 4 seats</button>
      <button onClick={() => chooseTable(2)}>Table with 2 teams </button>
      <p>{label}</p>
      <pre>{JSON.stringify(players)}</pre>
      <ul>
        {players.map((player, index) => (
          <li key={index}>
            <input
              type="text"
              value={player}
              onChange={(e) => updatePlayer(index, e.target.value)}
            />
          </li>
        ))}
      </ul>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <button onClick={startGame}>Start Game</button>
    </div>
  );
}

export default App;
