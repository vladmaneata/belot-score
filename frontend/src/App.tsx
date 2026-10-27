import { useState } from "react";

function App() {
  const [players, setPlayers] = useState<string[]>([]);
  const [gameId, setGameId] = useState<number | null>(null);
  const [seats, setSeats] = useState<number | null>(null);

  async function startGame() {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/games`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ players }),
    });
    const data = await response.json();
    setGameId(data.game_id);
  }

  function chooseTable(count: number) {
    setSeats(count);
    if (count === 2) {
      setPlayers(['Noi', "Voi"]);
  } else {
      setPlayers(Array(count).fill(""));
    }
  }

  function updatePlayer(index: number, value: string) {
    setPlayers(players.map((p, i) => (i === index ? value : p)));
  }

  let label = "No table selected";
  if (seats === 2) {
    label = "Selected a table with 2 teams";
  } else if (seats !== null) {
    label = `Selected a table with ${seats} seats`;
  }

  return (
    <div>
      <h1>Belot score</h1>
      <button onClick={() => chooseTable(3)}>Table with 3 seats</button>
      <button onClick={() => chooseTable(4)}>Table with 4 seats</button>
      <button onClick={() => chooseTable(2)}>Table with 2 teams </button>
      <p>{label}</p>
      <button onClick={startGame}>Start Game</button>
      {gameId !== null && <p>Game ID: {gameId}</p>}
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
    </div>
  );                                                                   
}

export default App;