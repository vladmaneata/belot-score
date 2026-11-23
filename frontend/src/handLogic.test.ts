import { describe, expect, it } from "vitest";

import {
  buildOthers,
  declarerPoints,
  blindHandDeclarerPoints,
  findDeclarer,
} from "./handLogic";

describe("findDeclarer", () => {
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
});

describe("declarerPoints", () => {
  it("calculates the declarer's points correctly", () => {
    const result = declarerPoints("10", { A: "3", B: "2", C: "" }, "C");
    expect(result).toBe(5);
  });
  it("calculates the blind hand declarer's points correctly", () => {
    const result = blindHandDeclarerPoints("18", { Noi: "", Voi: "4" }, "Noi");
    expect(result).toBe(26);
  });

  it("returns null if value is empty", () => {
    const result = declarerPoints("", { A: "3", B: "2", C: "" }, "C");
    expect(result).toBeNull();
  });
  it("works when the declarer's field was never typed", () => {
    const result = declarerPoints("10", { A: "3", B: "2" }, "C");
    expect(result).toBe(5);
  });
  it("the declarer can have zero points", () => {
    const result = declarerPoints("10", { A: "8", B: "2", C: "" }, "C");
    expect(result).toBe(0);
  });
});

describe("buildOthers", () => {
  it("builds the others correctly", () => {
    const result = buildOthers(["A", "B", "C"], { A: "3", B: "2", C: "" }, "C");
    expect(result).toEqual({ A: 3, B: 2 });
  });
  it("declarer has zero points", () => {
    const result = buildOthers(
      ["A", "B", "C"],
      { A: "8", B: "2", C: "0" },
      "C",
    );
    expect(result).toEqual({ A: 8, B: 2 });
  });
  it("works when the declarer's field was never typed", () => {
    const result = buildOthers(["A", "B", "C"], { A: "3", B: "2" }, "C");
    expect(result).toEqual({ A: 3, B: 2 });
  });
  it("numbers are not strings in the result", () => {
    const result = buildOthers(["A", "B", "C"], { A: "3", B: "2", C: "" }, "C");
    expect(typeof result.A).toBe("number");
    expect(typeof result.B).toBe("number");
  });
});
