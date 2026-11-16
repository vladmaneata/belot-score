import { useState, useEffect } from "react";
import GameScreen from "./GameScreen";
import PartiesScreen from "./PartiesScreen";
import PartyScreen from "./PartyScreen";
import CreatePartyScreen from "./CreatePartyScreen";
import { parsePartyId, parseGameId, partyHash, gameHash } from "./gameUrl";

function App() {
  const [partyId, setPartyId] = useState<number | null>(
    parsePartyId(window.location.hash),
  );
  const [gameId, setGameId] = useState<number | null>(
    parseGameId(window.location.hash),
  );
  const [creatingParty, setCreatingParty] = useState(false);
  const [gameNumber, setGameNumber] = useState<number | null>(null);

  // The address follows the state
  useEffect(() => {
    if (partyId === null) {
      window.location.hash = "";
    } else if (gameId === null) {
      window.location.hash = partyHash(partyId);
    } else {
      window.location.hash = gameHash(partyId, gameId);
    }
  }, [partyId, gameId]);

  // The state follows the address (back button, typed address)
  useEffect(() => {
    function handleHashChange() {
      setPartyId(parsePartyId(window.location.hash));
      setGameId(parseGameId(window.location.hash));
    }
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  if (creatingParty) {
    return (
      <CreatePartyScreen
        onCreated={(newPartyId, newGameId) => {
          setCreatingParty(false);
          setPartyId(newPartyId);
          setGameId(newGameId);
        }}
        onCancel={() => setCreatingParty(false)}
      />
    );
  }
  if (partyId !== null && gameId !== null) {
    return (
      <GameScreen
        gameId={gameId}
        onNewGame={() => setGameId(null)}
        game_number={gameNumber ?? undefined}
      />
    );
  }
  if (partyId !== null) {
    return (
      <PartyScreen
        partyId={partyId}
        onOpenGame={(id, game_number) => {
          setGameId(id);
          setGameNumber(game_number);
        }}
        onBack={() => setPartyId(null)}
      />
    );
  }
  return (
    <PartiesScreen
      onOpenParty={setPartyId}
      onNewParty={() => setCreatingParty(true)}
    />
  );
}
export default App;
