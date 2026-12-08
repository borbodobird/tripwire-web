import { describe, expect, it } from "vitest";
import { SAMPLE_CALLS } from "./samples.js";
import { checkLines } from "./scamCheck.js";

const scamLines = SAMPLE_CALLS.find((s) => s.id === "scam").lines;
const normalLines = SAMPLE_CALLS.find((s) => s.id === "normal").lines;

describe("checkLines", () => {
  it("rates the scam sample as high and says why", () => {
    const verdict = checkLines(scamLines);
    expect(verdict.level).toBe("high");
    expect(verdict.reasons).toContain("asks for gift cards");
    expect(verdict.reasons).toContain("threatens arrest or legal trouble");
  });

  it("gets more worried as the scam call goes on", () => {
    const levels = [1, 2, 3].map((n) => checkLines(scamLines.slice(0, n)).level);
    expect(levels).toEqual(["low", "medium", "high"]);
  });

  it("leaves the normal sample alone", () => {
    expect(checkLines(normalLines).level).toBe("low");
  });

  it("does not flag everyday calls", () => {
    const everyday = [
      ["Hi, this is Riverside Pharmacy. Your refill is ready for pickup, please bring your ID."],
      ["Your package will arrive tomorrow between two and four."],
      ["This is the fraud department at your bank. Did you make a forty dollar purchase at a gas station today?"],
      ["Mom, call me back when you get this, I need help moving the couch this weekend."],
    ];
    everyday.forEach((lines) => expect(checkLines(lines).level).toBe("low"));
  });

  it("copes with capitals and curly apostrophes", () => {
    const verdict = checkLines(["DON\u2019T TELL ANYONE. Buy GIFT CARDS Right Now."]);
    expect(verdict.reasons).toEqual(
      expect.arrayContaining([
        "asks for gift cards",
        "asks you to keep it secret",
        "pushes you to act right now",
      ]),
    );
  });

  it("only matches whole words", () => {
    expect(checkLines(["The first of the month is a Friday."]).reasons).toEqual([]);
  });

  it("lists the heaviest reasons first", () => {
    const { reasons } = checkLines(["Buy gift cards, it is urgent."]);
    expect(reasons[0]).toBe("asks for gift cards");
  });
});
