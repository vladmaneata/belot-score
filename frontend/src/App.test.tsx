// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import App from "./App";

vi.mock("./GameScreen", () => ({
  default: ({
    gameId,
    onNewGame,
  }: {
    gameId: number;
    onNewGame: () => void;
  }) => (
    <button type="button" onClick={onNewGame}>
      Game {gameId}
    </button>
  ),
}));

vi.mock("./PartiesScreen", () => ({
  default: ({
    onOpenParty,
    onNewParty,
  }: {
    onOpenParty: (partyId: number) => void;
    onNewParty: () => void;
  }) => (
    <div>
      <button type="button" onClick={() => onOpenParty(4)}>
        Open party
      </button>
      <button type="button" onClick={onNewParty}>
        Create party
      </button>
    </div>
  ),
}));

vi.mock("./PartyScreen", () => ({
  default: ({
    partyId,
    onOpenGame,
    onBack,
  }: {
    partyId: number;
    onOpenGame: (gameId: number) => void;
    onBack: () => void;
  }) => (
    <div>
      <p>Party {partyId}</p>
      <button type="button" onClick={() => onOpenGame(9)}>
        Open game
      </button>
      <button type="button" onClick={onBack}>
        Back to parties
      </button>
    </div>
  ),
}));

vi.mock("./CreatePartyScreen", () => ({
  default: ({
    onCreated,
    onCancel,
  }: {
    onCreated: (partyId: number, gameId: number) => void;
    onCancel: () => void;
  }) => (
    <div>
      <button type="button" onClick={() => onCreated(5, 10)}>
        Finish party creation
      </button>
      <button type="button" onClick={onCancel}>
        Cancel party creation
      </button>
    </div>
  ),
}));

afterEach(() => {
  cleanup();
  window.location.hash = "";
});

it("navigates between parties, a party, and its game", async () => {
  window.location.hash = "";
  const user = userEvent.setup();

  render(<App />);

  await user.click(screen.getByRole("button", { name: "Open party" }));
  expect(await screen.findByText("Party 4")).toBeTruthy();
  expect(window.location.hash).toBe("#party-4");

  await user.click(screen.getByRole("button", { name: "Open game" }));
  expect(await screen.findByRole("button", { name: "Game 9" })).toBeTruthy();
  expect(window.location.hash).toBe("#party-4/game-9");

  await user.click(screen.getByRole("button", { name: "Game 9" }));
  expect(await screen.findByText("Party 4")).toBeTruthy();
  expect(window.location.hash).toBe("#party-4");

  await user.click(screen.getByRole("button", { name: "Back to parties" }));
  expect(
    await screen.findByRole("button", { name: "Open party" }),
  ).toBeTruthy();
  expect(window.location.hash).toBe("");
});

it("opens a newly created party and its initial game", async () => {
  window.location.hash = "";
  const user = userEvent.setup();

  render(<App />);

  await user.click(screen.getByRole("button", { name: "Create party" }));
  await user.click(
    screen.getByRole("button", { name: "Finish party creation" }),
  );

  expect(await screen.findByRole("button", { name: "Game 10" })).toBeTruthy();
  expect(window.location.hash).toBe("#party-5/game-10");
});
