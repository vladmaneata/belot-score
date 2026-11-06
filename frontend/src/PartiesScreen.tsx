import { useState, useEffect } from "react";
import type { PartySummary } from "./types";
import { fetchParties } from "./api";

type PartiesScreenProps = {
  onOpenParty: (partyId: number) => void;
  onNewParty: () => void;
};

function PartiesScreen(props: PartiesScreenProps) {
  const [parties, setParties] = useState<PartySummary[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  useEffect(() => {
    async function loadParties() {
      setLoadError(null);
      const response = await fetchParties();
      if (response.ok) {
        const data: PartySummary[] = await response.json();
        setParties(data);
        setLoadError(null);
      } else {
        setLoadError("Failed to load parties");
      }
    }
    loadParties();
  }, []);
  if (loadError) {
    return <p>{loadError}</p>;
  }
  if (parties === null) {
    return <p>Loading parties...</p>;
  }
  return (
    <main>
      <header>
        <h1>Mese</h1>
        <button type="button" onClick={props.onNewParty}>
          Masă nouă
        </button>
      </header>

      <ul>
        {parties.map((party) => (
          <li key={party.party_id}>
            <button
              type="button"
              onClick={() => props.onOpenParty(party.party_id)}
            >
              <span>{party.players.join(" · ")}</span>
              <small>
                {party.number_of_games}{" "}
                {party.number_of_games === 1 ? "partidă" : "partide"}
              </small>
            </button>
          </li>
        ))}
      </ul>

      {parties.length === 0 && <p>Nu există încă nicio masă.</p>}
    </main>
  );
}

export default PartiesScreen;
