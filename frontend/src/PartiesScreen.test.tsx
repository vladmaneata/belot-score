// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { deleteParty, fetchParties } from "./api";
import PartiesScreen from "./PartiesScreen";

vi.mock("./api");

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
});

it("loads parties and opens the selected party", async () => {
  vi.mocked(fetchParties).mockResolvedValue(
    new Response(
      JSON.stringify([
        { party_id: 12, players: ["Ana", "Ion"], number_of_games: 2 },
      ]),
    ),
  );
  const onOpenParty = vi.fn();
  const user = userEvent.setup();

  render(<PartiesScreen onOpenParty={onOpenParty} onNewParty={() => {}} />);

  await user.click(await screen.findByRole("button", { name: /^Ana · Ion/ }));

  expect(onOpenParty).toHaveBeenCalledWith(12);
});

it("deletes the selected party and removes it from the list", async () => {
  vi.mocked(fetchParties).mockResolvedValue(
    new Response(
      JSON.stringify([
        { party_id: 12, players: ["Ana", "Ion"], number_of_games: 2 },
      ]),
    ),
  );
  vi.mocked(deleteParty).mockResolvedValue(new Response(null, { status: 204 }));
  const onOpenParty = vi.fn();
  const user = userEvent.setup();

  render(<PartiesScreen onOpenParty={onOpenParty} onNewParty={() => {}} />);

  const deleteButton = await screen.findByRole("button", {
    name: "Șterge masa: Ana · Ion",
  });
  expect(deleteButton.getAttribute("type")).toBe("button");
  await user.click(deleteButton);
  expect(deleteParty).toHaveBeenCalledWith(12);
  await waitFor(() => {
    expect(screen.queryByRole("button", { name: /^Ana · Ion/ })).toBeNull();
  });
  expect(onOpenParty).not.toHaveBeenCalled();
});

it("shows an empty state when there are no parties", async () => {
  vi.mocked(fetchParties).mockResolvedValue(new Response(JSON.stringify([])));

  render(<PartiesScreen onOpenParty={() => {}} onNewParty={() => {}} />);

  expect(await screen.findByText("Nu există încă nicio masă.")).toBeTruthy();
});

it("shows an error when the party list cannot be loaded", async () => {
  vi.mocked(fetchParties).mockResolvedValue(
    new Response("{}", { status: 500 }),
  );

  render(<PartiesScreen onOpenParty={() => {}} onNewParty={() => {}} />);

  expect(await screen.findByText("Nu s-au putut încărca mesele")).toBeTruthy();
});
