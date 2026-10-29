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
    <main className="app-shell setup-screen">
      <header className="screen-heading">
        <p className="eyebrow">Scorekeeping for the table</p>
        <h1>Belot score</h1>
      </header>
      <section className="setup-card" aria-label="Start a game">
        <h2>Choose your table</h2>
        <div className="table-options">
          <button
            className="button button-secondary"
            onClick={() => chooseTable(3)}
          >
            3 seats
          </button>
          <button
            className="button button-secondary"
            onClick={() => chooseTable(4)}
          >
            4 seats
          </button>
          <button
            className="button button-secondary"
            onClick={() => chooseTable(2)}
          >
            2 teams
          </button>
        </div>
        <p className="selection-label">{label}</p>
        {seats !== null && (
          <ul className="player-list">
            {players.map((player, index) => (
              <li key={index}>
                <label className="player-field">
                  <span>Player {index + 1}</span>
                  <input
                    type="text"
                    value={player}
                    onChange={(e) => updatePlayer(index, e.target.value)}
                    aria-label={`Player ${index + 1} name`}
                  />
                </label>
              </li>
            ))}
          </ul>
        )}
        {error && <p className="form-error">{error}</p>}
        <button
          className="button button-primary start-button"
          onClick={startGame}
        >
          Start Game
        </button>
      </section>
    </main>
  );
}

export default App;
