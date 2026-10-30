// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi, afterEach } from "vitest";
afterEach(() => {
  cleanup();
});

import GameScreen from "./GameScreen";
import { fetchGame, postHand } from "./api";

vi.mock("./api");

const game = {
  players: [
    { name: "Ion", score: 0, bolts: 0 },
    { name: "Ana", score: 0, bolts: 0 },
    { name: "Vlad", score: 0, bolts: 0 },
  ],
  target: 101,
  winner: null,
  history: [],
};

it("shows the players of the loaded game", async () => {
  vi.mocked(fetchGame).mockResolvedValue(new Response(JSON.stringify(game)));

  render(<GameScreen gameId={1} onNewGame={() => {}} />);

  expect(await screen.findByText("Ion")).toBeTruthy();
  expect(await screen.findByText("Ana")).toBeTruthy();
  expect(await screen.findByText("Vlad")).toBeTruthy();
});
it("sends a hand and shows the new scores", async () => {
  // 1. what the fake server answers
  vi.mocked(fetchGame).mockResolvedValue(new Response(JSON.stringify(game)));
  const gameAfterHand = {
    players: [
      { name: "Ion", score: 11, bolts: 0 },
      { name: "Ana", score: 5, bolts: 0 },
      { name: "Vlad", score: 0, bolts: 1 },
    ],
    target: 101,
    winner: null,
    history: [
      {
        value: 16,
        declarer: "Vlad",
        declarer_bolted: true,
        totals: { Ion: 11, Ana: 5, Vlad: 0 },
      },
    ],
  };
  vi.mocked(postHand).mockResolvedValue(
    new Response(JSON.stringify(gameAfterHand)),
  );

  // 2. draw the screen and wait until the game is loaded
  const user = userEvent.setup();
  render(<GameScreen gameId={1} onNewGame={() => {}} />);
  await screen.findByText("Ion");

  // 3. fill in the hand, like a player would
  const ionInput = screen.getByRole("spinbutton", { name: "Ion score" });
  const anaInput = screen.getByRole("spinbutton", { name: "Ana score" });
  const valueInput = screen.getByRole("spinbutton", { name: "Hand value" });
  await user.type(valueInput, "16");
  await user.type(ionInput, "7");
  await user.type(anaInput, "5");
  await user.click(screen.getByRole("button", { name: "Submit hand" }));

  // 4. check what was sent and what is shown
  expect(postHand).toHaveBeenCalledWith(1, "16", "Vlad", [], {
    Ion: 7,
    Ana: 5,
  });
  expect(await screen.findByText("11")).toBeTruthy();
  expect(await screen.findByText("5")).toBeTruthy();
  expect(await screen.findByText("BT")).toBeTruthy();
});
