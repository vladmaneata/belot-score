import { useState } from "react";
import type { PartySummary } from "./types";
import { deleteParty, fetchParties } from "./api";
import { useInitialLoad } from "./useInitialLoad";

type PartiesScreenProps = {
  onOpenParty: (partyId: number) => void;
  onNewParty: () => void;
};

function PartiesScreen(props: PartiesScreenProps) {
  const {
    data: parties,
    setData: setParties,
    error: initialError,
    networkError,
    slow,
    retry,
  } = useInitialLoad<PartySummary[]>(
    fetchParties,
    "Nu s-au putut încărca mesele",
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  async function deleteSelectedParty(partyId: number) {
    const response = await deleteParty(partyId);
    if (!response.ok) {
      setLoadError("Nu s-a putut șterge masa");
      return;
    }
    setParties((prev) => prev?.filter((p) => p.party_id !== partyId) ?? null);
  }
  if (loadError || initialError) {
    return (
      <main className="app-shell setup-screen status-screen">
        <section className="setup-card status-card">
          <p className="form-error status-error" role="alert">
            {loadError || initialError}
          </p>
          {networkError && (
            <button
              className="button button-primary start-button"
              type="button"
              onClick={retry}
            >
              Reîncearcă
            </button>
          )}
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
          {slow && (
            <p className="status-description">
              Se pornește serverul… prima deschidere poate dura până la un
              minut.
            </p>
          )}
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
