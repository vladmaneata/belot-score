// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createPartyGame, fetchParty } from "./api";
import PartyScreen from "./PartyScreen";

vi.mock("./api");

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
});

it("shows the party games and opens a selected game", async () => {
  vi.mocked(fetchParty)
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          party_id: 4,
          players: ["Ana", "Ion"],
          games: [
            { game_id: 21, winner: null },
            { game_id: 22, winner: "Ana" },
          ],
        }),
      ),
    )
    .mockReturnValue(new Promise<Response>(() => {}));
  const onOpenGame = vi.fn();
  const user = userEvent.setup();

  render(<PartyScreen partyId={4} onOpenGame={onOpenGame} onBack={() => {}} />);

  await user.click(await screen.findByRole("button", { name: /Partida 1/ }));

  expect(screen.getByRole("heading", { name: "Ana · Ion" })).toBeTruthy();
  expect(screen.getByText("În desfășurare")).toBeTruthy();
  expect(screen.getByText("Câștigă: Ana")).toBeTruthy();
  expect(onOpenGame).toHaveBeenCalledWith(21);
});

it("renders a separate visual-only delete button for each game", async () => {
  vi.mocked(fetchParty).mockResolvedValue(
    new Response(
      JSON.stringify({
        party_id: 4,
        players: ["Ana", "Ion"],
        games: [
          { game_id: 21, winner: null },
          { game_id: 22, winner: "Ana" },
        ],
      }),
    ),
  );
  const onOpenGame = vi.fn();
  const user = userEvent.setup();

  render(<PartyScreen partyId={4} onOpenGame={onOpenGame} onBack={() => {}} />);

  const deleteButton = await screen.findByRole("button", {
    name: "Șterge partida 1",
  });
  expect(
    screen.getAllByRole("button", { name: /^Șterge partida/ }),
  ).toHaveLength(2);
  expect(deleteButton.getAttribute("type")).toBe("button");
  await user.click(deleteButton);
  expect(onOpenGame).not.toHaveBeenCalled();
});

it("returns to the party list", async () => {
  vi.mocked(fetchParty).mockReturnValue(new Promise<Response>(() => {}));
  const onBack = vi.fn();
  const user = userEvent.setup();

  render(<PartyScreen partyId={4} onOpenGame={() => {}} onBack={onBack} />);

  await user.click(screen.getByRole("button", { name: "← Mese" }));

  expect(onBack).toHaveBeenCalledOnce();
});

it("creates and opens a new game in the party", async () => {
  vi.mocked(fetchParty).mockReturnValue(new Promise<Response>(() => {}));
  vi.mocked(createPartyGame).mockResolvedValue(
    new Response(JSON.stringify({ game_id: 23 })),
  );
  const onOpenGame = vi.fn();
  const user = userEvent.setup();

  render(<PartyScreen partyId={4} onOpenGame={onOpenGame} onBack={() => {}} />);

  await user.click(screen.getByRole("button", { name: "Joaca Noua" }));

  expect(createPartyGame).toHaveBeenCalledWith(4);
  expect(onOpenGame).toHaveBeenCalledWith(23);
});

it("shows an error when party details cannot be loaded", async () => {
  vi.mocked(fetchParty).mockResolvedValue(new Response("{}", { status: 500 }));

  render(<PartyScreen partyId={4} onOpenGame={() => {}} onBack={() => {}} />);

  expect(await screen.findByText("Failed to load party games")).toBeTruthy();
});
