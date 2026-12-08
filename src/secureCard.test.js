import { describe, expect, it } from "vitest";
import { lockCard, makeFamilyKeys, unlockCard } from "./secureCard.js";

describe("secureCard", () => {
  it("locks a card and unlocks it with the matching key", async () => {
    const keys = makeFamilyKeys();
    const card = { level: "high", reasons: ["asks for gift cards"] };
    const locked = await lockCard(keys.publicKey, card);
    expect(locked).not.toContain("gift");
    expect(await unlockCard(keys.secretKey, locked)).toEqual(card);
  });

  it("will not unlock with somebody else's key", async () => {
    const mine = makeFamilyKeys();
    const theirs = makeFamilyKeys();
    const locked = await lockCard(mine.publicKey, { hello: "there" });
    await expect(unlockCard(theirs.secretKey, locked)).rejects.toThrow();
  });

  it("notices a card that was changed", async () => {
    const keys = makeFamilyKeys();
    const locked = JSON.parse(await lockCard(keys.publicKey, { n: 1 }));
    const first = locked.body[0] === "A" ? "B" : "A";
    locked.body = first + locked.body.slice(1);
    await expect(unlockCard(keys.secretKey, JSON.stringify(locked))).rejects.toThrow();
  });

  it("makes ML-KEM-768 sized keys", () => {
    const keys = makeFamilyKeys();
    expect(atob(keys.publicKey)).toHaveLength(1184);
    expect(atob(keys.secretKey)).toHaveLength(2400);
  });
});
