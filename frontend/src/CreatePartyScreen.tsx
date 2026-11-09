import { useState } from "react";
import { createParty } from "./api";
type CreatePartyScreenProps = {
  onCreated: (newPartyId: number, newGameId: number) => void;
  onCancel: () => void;
};
function CreatePartyScreen({ onCreated, onCancel }: CreatePartyScreenProps) {
  const [players, setPlayers] = useState<string[]>([]);
  const [seats, setSeats] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function startParty() {
    const response = await createParty(players);
    const data = await response.json();
    if (response.ok) {
      onCreated(data.party_id, data.game_id);
      setError(null);
    } else {
      setError(data.detail || "Nu s-a putut începe partida");
    }
  }

  function chooseTable(count: number) {
    setSeats(count);
    setError(null);
    if (count === 2) {
      setPlayers(["Voi", "Noi"]);
    } else {
      setPlayers(Array(count).fill(""));
    }
  }

  function updatePlayer(index: number, value: string) {
    setError(null);
    setPlayers(players.map((p, i) => (i === index ? value : p)));
  }
  let label = "Nu ai ales nicio masă";
  if (seats === 2) {
    label = "Ai ales o masă cu 2 echipe";
  } else if (seats !== null) {
    label = `Ai ales o masă cu ${seats} locuri`;
  }
  return (
    <main className="app-shell setup-screen create-party-screen">
      <header className="screen-heading create-party-heading">
        <button
          className="button button-secondary"
          type="button"
          onClick={onCancel}
        >
          ← Mese
        </button>
        <div className="create-party-title">
          <p className="eyebrow">Ține scorul la masă</p>
          <h1>Scor Belot</h1>
        </div>
      </header>
      <section className="setup-card" aria-label="Începe o partidă">
        <h2>Alege masa</h2>
        <div className="table-options">
          <button
            className="button button-secondary"
            onClick={() => chooseTable(3)}
          >
            3 locuri
          </button>
          <button
            className="button button-secondary"
            onClick={() => chooseTable(4)}
          >
            4 locuri
          </button>
          <button
            className="button button-secondary"
            onClick={() => chooseTable(2)}
          >
            2 echipe
          </button>
        </div>
        <p className="selection-label">{label}</p>
        {seats !== null && (
          <ul className="player-list">
            {players.map((player, index) => (
              <li key={index}>
                <label className="player-field">
                  <span>Jucătorul {index + 1}</span>
                  <input
                    type="text"
                    value={player}
                    onChange={(e) => updatePlayer(index, e.target.value)}
                    aria-label={`Numele jucătorului ${index + 1}`}
                  />
                </label>
              </li>
            ))}
          </ul>
        )}
        {error && <p className="form-error">{error}</p>}
        <button
          className="button button-primary start-button"
          onClick={startParty}
        >
          Începe masa
        </button>
      </section>
    </main>
  );
}

export default CreatePartyScreen;
