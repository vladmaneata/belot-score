// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createParty } from "./api";
import CreatePartyScreen from "./CreatePartyScreen";

vi.mock("./api");

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
});

it("creates a party with the entered player names", async () => {
  vi.mocked(createParty).mockResolvedValue(
    new Response(JSON.stringify({ party_id: 5, game_id: 8 })),
  );
  const onCreated = vi.fn();
  const user = userEvent.setup();

  render(<CreatePartyScreen onCreated={onCreated} onCancel={() => {}} />);

  await user.click(screen.getByRole("button", { name: "3 locuri" }));
  await user.type(
    screen.getByRole("textbox", { name: "Numele jucătorului 1" }),
    "Ana",
  );
  await user.type(
    screen.getByRole("textbox", { name: "Numele jucătorului 2" }),
    "Ion",
  );
  await user.type(
    screen.getByRole("textbox", { name: "Numele jucătorului 3" }),
    "Mihai",
  );
  await user.click(screen.getByRole("button", { name: "Începe masa" }));

  expect(createParty).toHaveBeenCalledWith(["Ana", "Ion", "Mihai"]);
  expect(onCreated).toHaveBeenCalledWith(5, 8);
});

it("shows the server error when party creation fails", async () => {
  vi.mocked(createParty).mockResolvedValue(
    new Response(JSON.stringify({ detail: "Player names are required" }), {
      status: 422,
    }),
  );
  const user = userEvent.setup();

  render(<CreatePartyScreen onCreated={() => {}} onCancel={() => {}} />);

  await user.click(screen.getByRole("button", { name: "Începe masa" }));

  expect(await screen.findByText("Player names are required")).toBeTruthy();
});

it("cancels party creation", async () => {
  const onCancel = vi.fn();
  const user = userEvent.setup();

  render(<CreatePartyScreen onCreated={() => {}} onCancel={onCancel} />);

  await user.click(screen.getByRole("button", { name: "← Mese" }));

  expect(onCancel).toHaveBeenCalledOnce();
});
