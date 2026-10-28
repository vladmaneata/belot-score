import { expect, it } from "vitest";

import { findDeclarer } from "./handLogic";

it("returns the only player with an empty field", () => {
  const result = findDeclarer(["A", "B", "C"], { A: "7", B: "5", C: "" });
  expect(result).toBe("C");
});

it("returns null if no player has an empty field", () => {
  const result = findDeclarer(["A", "B", "C"], { A: "7", B: "5", C: "3" });
  expect(result).toBeNull();
});

it("returns null if more than one player has an empty field", () => {
  const result = findDeclarer(["A", "B", "C"], { A: "", B: "5", C: "" });
  expect(result).toBeNull();
});

it("returns the only player with an undefined field", () => {
  const result = findDeclarer(["A", "B", "C"], {
    B: "5",
    C: "3",
  });
  expect(result).toBe("A");
});

it("returns null if more than one player has an undefined field", () => {
  const result = findDeclarer(["A", "B", "C"], {
    B: "5",
  });
  expect(result).toBeNull();
});

it("returns the player with space as an empty field", () => {
  const result = findDeclarer(["A", "B", "C"], { A: "7", B: "5", C: "  " });
  expect(result).toBe("C");
});
