// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createPartyGame, deleteGame, fetchParty } from "./api";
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

  expect(screen.getByRole("heading", { name: "Ana: 1 · Ion: 0" })).toBeTruthy();
  expect(screen.getByText("În desfășurare")).toBeTruthy();
  expect(screen.getByText("Câștigă: Ana")).toBeTruthy();
  expect(onOpenGame).toHaveBeenCalledWith(21, 1);
});

it("deletes the selected game and removes it from the list", async () => {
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
  vi.mocked(deleteGame).mockResolvedValue(new Response(null, { status: 204 }));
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
  expect(deleteGame).toHaveBeenCalledWith(21);
  await waitFor(() => {
    expect(screen.queryByText("În desfășurare")).toBeNull();
  });
  expect(screen.getByText("Câștigă: Ana")).toBeTruthy();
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
  vi.mocked(createPartyGame).mockResolvedValue(
    new Response(JSON.stringify({ game_id: 23 })),
  );
  const onOpenGame = vi.fn();
  const user = userEvent.setup();

  render(<PartyScreen partyId={4} onOpenGame={onOpenGame} onBack={() => {}} />);

  await user.click(await screen.findByRole("button", { name: "Joaca nouă" }));

  expect(createPartyGame).toHaveBeenCalledWith(4);
  expect(onOpenGame).toHaveBeenCalledWith(23, 3);
});

it("shows an error when party details cannot be loaded", async () => {
  vi.mocked(fetchParty).mockResolvedValue(new Response("{}", { status: 500 }));

  render(<PartyScreen partyId={4} onOpenGame={() => {}} onBack={() => {}} />);

  expect(
    await screen.findByText("Nu s-au putut încărca partidele mesei"),
  ).toBeTruthy();
});
