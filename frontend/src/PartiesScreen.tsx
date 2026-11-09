import { useState, useEffect } from "react";
import type { PartySummary } from "./types";
import { deleteParty, fetchParties } from "./api";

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
        setLoadError("Nu s-au putut încărca mesele");
      }
    }
    loadParties();
  }, []);
  async function deleteSelectedParty(partyId: number) {
    const response = await deleteParty(partyId);
    if (!response.ok) {
      setLoadError("Nu s-a putut șterge masa");
      return;
    }
    setParties((prev) => prev?.filter((p) => p.party_id !== partyId) ?? null);
  }
  if (loadError) {
    return (
      <main className="app-shell setup-screen status-screen">
        <section className="setup-card status-card">
          <p className="form-error status-error" role="alert">
            {loadError}
          </p>
        </section>
      </main>
    );
  }
  if (parties === null) {
    return (
      <main className="app-shell setup-screen status-screen">
        <section className="setup-card status-card" role="status">
          <span className="loading-spinner" aria-hidden="true" />
          <h2>Se încarcă mesele...</h2>
        </section>
      </main>
    );
  }
  return (
    <main className="app-shell parties-screen">
      <header className="parties-heading">
        <h1>Mese</h1>
        <button
          className="button button-primary"
          type="button"
          onClick={props.onNewParty}
        >
          Masă nouă
        </button>
      </header>

      <ul className="player-list party-list">
        {parties.map((party) => (
          <li className="party-list-item" key={party.party_id}>
            <button
              className="button button-secondary party-row"
              type="button"
              onClick={() => props.onOpenParty(party.party_id)}
            >
              <span>{party.players.join(" · ")}</span>
              <small>
                {party.number_of_games}{" "}
                {party.number_of_games === 1 ? "partidă" : "partide"}
              </small>
            </button>
            <button
              className="button party-delete-button"
              type="button"
              aria-label={`Șterge masa: ${party.players.join(" · ")}`}
              onClick={async () => {
                deleteSelectedParty(party.party_id);
              }}
            >
              Șterge
            </button>
          </li>
        ))}
      </ul>

      {parties.length === 0 && (
        <section className="setup-card status-card party-empty">
          <p className="status-description">Nu există încă nicio masă.</p>
        </section>
      )}
    </main>
  );
}

export default PartiesScreen;
