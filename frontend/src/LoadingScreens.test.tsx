// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fetchGame, fetchParties, fetchParty } from "./api";
import GameScreen from "./GameScreen";
import PartiesScreen from "./PartiesScreen";
import PartyScreen from "./PartyScreen";

vi.mock("./api");

const hint =
  "Se pornește serverul… prima deschidere poate dura până la un minut.";
const cases = [
  {
    name: "parties",
    fetch: vi.mocked(fetchParties),
    renderScreen: () => (
      <PartiesScreen onOpenParty={() => {}} onNewParty={() => {}} />
    ),
    response: [],
    loaded: "Nu există încă nicio masă.",
  },
  {
    name: "party",
    fetch: vi.mocked(fetchParty),
    renderScreen: () => (
      <PartyScreen partyId={4} onOpenGame={() => {}} onBack={() => {}} />
    ),
    response: { party_id: 4, players: ["Ana", "Ion"], games: [] },
    loaded: "Ana: 0 · Ion: 0",
  },
  {
    name: "game",
    fetch: vi.mocked(fetchGame),
    renderScreen: () => <GameScreen gameId={21} onNewGame={() => {}} />,
    response: {
      players: [
        { name: "Ana", score: 0, bolts: 0 },
        { name: "Ion", score: 0, bolts: 0 },
      ],
      target: 101,
      winner: null,
      history: [],
    },
    loaded: "Ana",
  },
];

beforeEach(() => {
  vi.resetAllMocks();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it.each(cases)(
  "$name shows the slow-start hint after four seconds and clears its timer",
  ({ fetch, renderScreen }) => {
    vi.useFakeTimers();
    fetch.mockReturnValue(new Promise<Response>(() => {}));
    const { unmount } = render(renderScreen());
    act(() => vi.advanceTimersByTime(3999));
    expect(screen.queryByText(hint)).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText(hint)).toBeTruthy();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  },
);

it.each(cases)(
  "$name retries a failed network request",
  async ({ fetch, renderScreen, response, loaded }) => {
    fetch
      .mockRejectedValueOnce(new TypeError("Network error"))
      .mockResolvedValueOnce(new Response(JSON.stringify(response)));
    const user = userEvent.setup();
    render(renderScreen());
    expect(await screen.findByRole("alert")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Reîncearcă" }));
    expect((await screen.findAllByText(loaded)).length).toBeGreaterThan(0);
    expect(fetch).toHaveBeenCalledTimes(2);
  },
);

it.each(cases)(
  "$name clears the slow-start hint when the request completes",
  async ({ fetch, renderScreen, response }) => {
    vi.useFakeTimers();
    const setTimer = vi.spyOn(window, "setTimeout");
    const clearTimer = vi.spyOn(window, "clearTimeout");
    let resolve!: (response: Response) => void;
    fetch.mockReturnValue(new Promise<Response>((done) => (resolve = done)));
    render(renderScreen());
    const timerIndex = setTimer.mock.calls.findIndex(
      (call) => call[1] === 4000,
    );
    const timer = setTimer.mock.results[timerIndex].value;
    act(() => vi.advanceTimersByTime(4000));
    expect(screen.getByText(hint)).toBeTruthy();
    await act(async () => resolve(new Response(JSON.stringify(response))));
    expect(screen.queryByText(hint)).toBeNull();
    expect(clearTimer).toHaveBeenCalledWith(timer);
    setTimer.mockRestore();
    clearTimer.mockRestore();
  },
);

it("ignores an older party request after navigating to another party", async () => {
  let resolveFirst!: (response: Response) => void;
  vi.mocked(fetchParty)
    .mockReturnValueOnce(new Promise<Response>((done) => (resolveFirst = done)))
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({ party_id: 5, players: ["Nou"], games: [] }),
      ),
    );
  const { rerender } = render(
    <PartyScreen partyId={4} onOpenGame={() => {}} onBack={() => {}} />,
  );
  rerender(<PartyScreen partyId={5} onOpenGame={() => {}} onBack={() => {}} />);
  expect(await screen.findByText("Nou: 0")).toBeTruthy();
  await act(async () =>
    resolveFirst(
      new Response(
        JSON.stringify({ party_id: 4, players: ["Vechi"], games: [] }),
      ),
    ),
  );
  expect(screen.queryByText("Vechi: 0")).toBeNull();
  expect(screen.getByText("Nou: 0")).toBeTruthy();
});

it("clears the previous party while loading a different party", async () => {
  vi.mocked(fetchParty)
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({ party_id: 4, players: ["Vechi"], games: [] }),
      ),
    )
    .mockReturnValueOnce(new Promise<Response>(() => {}));
  const { rerender } = render(
    <PartyScreen partyId={4} onOpenGame={() => {}} onBack={() => {}} />,
  );
  expect(await screen.findByText("Vechi: 0")).toBeTruthy();
  rerender(<PartyScreen partyId={5} onOpenGame={() => {}} onBack={() => {}} />);
  expect(screen.queryByText("Vechi: 0")).toBeNull();
  expect(screen.getByRole("status")).toBeTruthy();
});
