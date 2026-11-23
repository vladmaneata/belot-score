// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi, afterEach } from "vitest";
afterEach(() => {
  cleanup();
});

import GameScreen from "./GameScreen";
import { drowHand } from "./historyRows";
import { fetchGame, penalize, postHand, undoLastHand } from "./api";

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

it("announces loading in the app layout until the game is ready", async () => {
  let resolveResponse!: (response: Response) => void;
  vi.mocked(fetchGame).mockReturnValueOnce(
    new Promise<Response>((resolve) => {
      resolveResponse = resolve;
    }),
  );
  render(<GameScreen gameId={1} onNewGame={() => {}} />);

  const status = screen.getByRole("status");
  expect(status.textContent).toContain("Se încarcă partida");
  expect(screen.getByRole("main").contains(status)).toBe(true);
  expect(screen.getByRole("heading", { name: "Scor Belot" })).toBeTruthy();

  resolveResponse(new Response(JSON.stringify(game)));

  expect(
    await screen.findByText("Ion", { selector: ".player-name" }),
  ).toBeTruthy();
  expect(screen.queryByRole("status")).toBeNull();
});

it("shows a load error in the app layout and offers a new game", async () => {
  vi.mocked(fetchGame).mockResolvedValueOnce(
    new Response(JSON.stringify({ detail: "Partida nu a fost găsită" }), {
      status: 404,
    }),
  );
  const onNewGame = vi.fn();
  const user = userEvent.setup();
  render(<GameScreen gameId={999} onNewGame={onNewGame} />);

  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toContain("Partida nu a fost găsită");
  expect(screen.getByRole("main").contains(alert)).toBe(true);
  expect(
    screen.getByRole("heading", { name: "Nu s-a putut încărca partida" }),
  ).toBeTruthy();
  expect(screen.queryByRole("status")).toBeNull();

  await user.click(screen.getByRole("button", { name: "Partidă nouă" }));

  expect(onNewGame).toHaveBeenCalledOnce();
});

it("colors bolted and penalized scores red and successful declarer scores green", () => {
  const names = ["Ion", "Ana", "Vlad"];
  const hand = {
    kind: "hand" as const,
    value: 16,
    declarer: "Ion",
    declarer_bolted: false,
    totals: { Ion: 16, Ana: 0, Vlad: 0 },
  };
  render(
    <table>
      <tbody>
        {drowHand(hand, 0, names)}
        {drowHand({ ...hand, declarer_bolted: true }, 1, names)}
        {drowHand(
          {
            kind: "penalty",
            player: "Ana",
            totals: { Ion: 16, Ana: -10, Vlad: 0 },
          },
          2,
          names,
        )}
      </tbody>
    </table>,
  );

  expect(screen.getAllByText("16", { selector: "strong" })[0].className).toBe(
    "score-success",
  );
  expect(screen.getByText("BT").className).toBe("score-danger");
  const penaltyRow = screen.getAllByRole("row")[2];
  const penalizedPlayerCell = within(penaltyRow).getAllByRole("cell")[1];
  expect(within(penalizedPlayerCell).getByText("-10").className).toBe(
    "score-danger",
  );
});

it("shows the current Dealer and a non-submitting Undo last hand button", async () => {
  vi.mocked(fetchGame).mockResolvedValue(new Response(JSON.stringify(game)));
  render(<GameScreen gameId={1} onNewGame={() => {}} />);

  expect((await screen.findByText("Împarte:")).textContent).toBe(
    "Împarte: Ion",
  );
  const undoButton = screen.getByRole("button", {
    name: "Anulează ultima mână",
  });
  expect(undoButton.getAttribute("type")).toBe("button");
});

it("undoes the last hand and refreshes the history, scores, bolts, and Dealer", async () => {
  vi.mocked(fetchGame).mockResolvedValue(
    new Response(
      JSON.stringify({
        ...game,
        players: [
          { name: "Ion", score: 11, bolts: 0 },
          { name: "Ana", score: 5, bolts: 0 },
          { name: "Vlad", score: 0, bolts: 1 },
        ],
        history: [
          {
            kind: "hand",
            value: 16,
            declarer: "Vlad",
            declarer_bolted: true,
            totals: { Ion: 11, Ana: 5, Vlad: 0 },
          },
        ],
      }),
    ),
  );
  vi.mocked(undoLastHand).mockResolvedValue(new Response(JSON.stringify(game)));
  const user = userEvent.setup();
  render(<GameScreen gameId={42} onNewGame={() => {}} />);

  await screen.findByText("BT", { selector: "strong" });
  expect(screen.getByText("Împarte:").textContent).toBe("Împarte: Ana");
  await user.click(
    screen.getByRole("button", { name: "Anulează ultima mână" }),
  );

  expect(undoLastHand).toHaveBeenCalledWith(42);
  expect((await screen.findByText("Împarte:")).textContent).toBe(
    "Împarte: Ion",
  );
  expect(screen.queryByText("BT", { selector: "strong" })).toBeNull();
  expect(screen.queryByText("11", { selector: "td" })).toBeNull();
  expect(screen.getAllByText("BT: 0")).toHaveLength(3);
  expect(screen.getAllByRole("row")).toHaveLength(2);
});

it("shows an undo error without discarding history and clears it after a successful retry", async () => {
  const gameWithSkip = {
    ...game,
    history: [{ kind: "skip", totals: { Ion: 0, Ana: 0, Vlad: 0 } }],
  };
  vi.mocked(fetchGame).mockResolvedValue(
    new Response(JSON.stringify(gameWithSkip)),
  );
  vi.mocked(undoLastHand)
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({ detail: "Nu există nicio mână de anulat" }),
        {
          status: 422,
        },
      ),
    )
    .mockResolvedValueOnce(new Response(JSON.stringify(game)));
  const user = userEvent.setup();
  render(<GameScreen gameId={1} onNewGame={() => {}} />);
  await screen.findByText("PAS");

  await user.click(
    screen.getByRole("button", { name: "Anulează ultima mână" }),
  );

  expect(
    await screen.findByText("Nu există nicio mână de anulat"),
  ).toBeTruthy();
  expect(screen.getByText("PAS")).toBeTruthy();
  expect(screen.getByText("Împarte:").textContent).toBe("Împarte: Ana");

  await user.click(
    screen.getByRole("button", { name: "Anulează ultima mână" }),
  );

  expect((await screen.findByText("Împarte:")).textContent).toBe(
    "Împarte: Ion",
  );
  expect(screen.queryByText("Nu există nicio mână de anulat")).toBeNull();
  expect(screen.queryByText("PAS")).toBeNull();
});

it("places the Dealer below the inputs and before the actions with a long history", async () => {
  const history = Array.from({ length: 31 }, () => ({
    kind: "skip",
    totals: { Ion: 0, Ana: 0, Vlad: 0 },
  }));
  vi.mocked(fetchGame).mockResolvedValue(
    new Response(JSON.stringify({ ...game, history })),
  );
  render(<GameScreen gameId={1} onNewGame={() => {}} />);

  const dealer = await screen.findByText("Împarte:");
  expect(dealer.textContent).toBe("Împarte: Ana");
  expect(dealer.closest("table")).toBeNull();
  const scoreSheet = dealer.previousElementSibling;
  expect(scoreSheet?.className).toBe("score-sheet-wrap");
  expect(scoreSheet?.querySelector("tbody tr:last-child")?.className).toBe(
    "entry-row",
  );
  expect(dealer.nextElementSibling?.className).toBe("game-actions");
  expect(screen.getAllByText("Împarte:")).toHaveLength(1);
});

it("shows the players of the loaded game", async () => {
  vi.mocked(fetchGame).mockResolvedValue(new Response(JSON.stringify(game)));

  render(<GameScreen gameId={1} onNewGame={() => {}} />);

  expect(
    await screen.findByText("Ion", { selector: ".player-name" }),
  ).toBeTruthy();
  expect(await screen.findByText("Ana")).toBeTruthy();
  expect(await screen.findByText("Vlad")).toBeTruthy();
});

it("returns to the party from an in-progress game", async () => {
  vi.mocked(fetchGame).mockResolvedValue(new Response(JSON.stringify(game)));
  const onNewGame = vi.fn();
  const user = userEvent.setup();

  render(<GameScreen gameId={1} onNewGame={onNewGame} />);

  await user.click(
    await screen.findByRole("button", { name: "← Înapoi la masă" }),
  );

  expect(onNewGame).toHaveBeenCalledOnce();
});

it("keeps compact skip and no-tricks controls beside their related inputs", async () => {
  vi.mocked(fetchGame).mockResolvedValue(new Response(JSON.stringify(game)));

  render(<GameScreen gameId={1} onNewGame={() => {}} />);

  const ionScore = await screen.findByRole("spinbutton", { name: "Scor Ion" });
  const playerEntry = ionScore.parentElement;
  expect(playerEntry?.classList.contains("player-entry")).toBe(true);
  const playerControls = playerEntry?.querySelector(".player-controls");
  expect(playerControls?.classList.contains("player-controls")).toBe(true);
  const noTricksButton = screen.getByRole("button", {
    name: "Marchează Ion fără nicio levată",
  });
  expect(noTricksButton.textContent).toBe("-10");
  expect(noTricksButton.parentElement).toBe(playerControls);
  const penaltyButton = playerControls?.querySelector(".penalty-button");
  expect(penaltyButton?.textContent?.trim()).toBe("");
  expect(penaltyButton?.getAttribute("aria-label")).toBe("Penalizare");
  expect(penaltyButton?.getAttribute("title")).toBe("Penalizare");
  expect(penaltyButton?.querySelector("svg rect")).not.toBeNull();
  expect(penaltyButton?.getAttribute("type")).toBe("button");
  expect(penaltyButton?.parentElement).toBe(playerControls);

  const submitButton = screen.getByRole("button", {
    name: "Înregistrează mâna",
  });
  const gameActions = submitButton.parentElement;
  expect(gameActions?.classList.contains("game-actions")).toBe(true);
  expect(
    screen.getByRole("button", { name: "Treci peste mână" }).parentElement,
  ).toBe(gameActions);
});

it("toggles the -10 No Tricks score on and off", async () => {
  vi.mocked(fetchGame).mockResolvedValue(new Response(JSON.stringify(game)));
  const user = userEvent.setup();

  render(<GameScreen gameId={1} onNewGame={() => {}} />);

  const scoreInput = await screen.findByRole("spinbutton", {
    name: "Scor Ion",
  });
  const noTricksButton = screen.getByRole("button", {
    name: "Marchează Ion fără nicio levată",
  });

  await user.click(noTricksButton);

  expect(scoreInput).toHaveProperty("value", "-10");
  expect(scoreInput).toHaveProperty("disabled", true);
  const undoButton = screen.getByRole("button", {
    name: "Anulează marcarea lui Ion fără nicio levată",
  });
  expect(undoButton.getAttribute("aria-pressed")).toBe("true");

  await user.click(undoButton);

  expect(scoreInput).toHaveProperty("value", "");
  expect(scoreInput).toHaveProperty("disabled", false);
  const markNoTricksButton = screen.getByRole("button", {
    name: "Marchează Ion fără nicio levată",
  });
  expect(markNoTricksButton.getAttribute("aria-pressed")).toBe("false");
});

it("sends a penalty for the selected player and shows the updated history", async () => {
  vi.mocked(fetchGame).mockResolvedValue(new Response(JSON.stringify(game)));
  vi.mocked(penalize).mockResolvedValue(
    new Response(
      JSON.stringify({
        ...game,
        history: [
          {
            kind: "penalty",
            player: "Ion",
            totals: { Ion: -10, Ana: 0, Vlad: 0 },
          },
        ],
      }),
    ),
  );
  const user = userEvent.setup();

  render(<GameScreen gameId={1} onNewGame={() => {}} />);
  await screen.findByRole("spinbutton", { name: "Scor Ion" });

  await user.click(screen.getAllByRole("button", { name: "Penalizare" })[0]);

  expect(penalize).toHaveBeenCalledWith(1, "Ion");
  const penaltyRow = await screen.findByRole("row", { name: "-10 0 0 -10" });
  const cells = within(penaltyRow).getAllByRole("cell");
  expect(within(cells[0]).getByText("-10").className).toBe("score-danger");
  expect(within(cells[3]).getByText("-10")).toBeTruthy();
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
  await screen.findByRole("spinbutton", { name: "Scor Ion" });

  // 3. fill in the hand, like a player would
  const ionInput = screen.getByRole("spinbutton", { name: "Scor Ion" });
  const anaInput = screen.getByRole("spinbutton", { name: "Scor Ana" });
  const valueInput = screen.getByRole("spinbutton", {
    name: "Valoarea mâinii",
  });
  await user.type(valueInput, "16");
  await user.type(ionInput, "7");
  await user.type(anaInput, "5");
  await user.click(screen.getByRole("button", { name: "Înregistrează mâna" }));

  // 4. check what was sent and what is shown
  expect(postHand).toHaveBeenCalledWith(
    1,
    "16",
    "Vlad",
    [],
    {
      Ion: 7,
      Ana: 5,
    },
    false,
  );
  expect(await screen.findByText("11")).toBeTruthy();
  expect(await screen.findByText("5")).toBeTruthy();
  expect(await screen.findByText("BT: 1")).toBeTruthy();
});
