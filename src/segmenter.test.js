import { describe, expect, it } from "vitest";
import { loudness, makeSegmenter } from "./segmenter.js";

const FRAME = 2048;
const quiet = () => new Float32Array(FRAME);
const loud = () => new Float32Array(FRAME).fill(0.2);

function feedAll(feed, frames) {
  return frames.map((f) => feed(f));
}

describe("loudness", () => {
  it("is zero for silence and the level for a steady tone", () => {
    expect(loudness(quiet())).toBe(0);
    expect(loudness(new Float32Array(FRAME).fill(0.5))).toBeCloseTo(0.5);
  });
});

describe("makeSegmenter", () => {
  it("ignores silence", () => {
    const feed = makeSegmenter();
    expect(feedAll(feed, [quiet(), quiet(), quiet()])).toEqual([null, null, null]);
  });

  it("returns one phrase after a pause, with a little lead-in", () => {
    const feed = makeSegmenter();
    feedAll(feed, [quiet(), quiet(), quiet()]);
    feedAll(feed, Array.from({ length: 6 }, loud));
    const results = feedAll(feed, Array.from({ length: 5 }, quiet));
    const phrase = results.at(-1);
    expect(results.slice(0, -1).every((r) => r === null)).toBe(true);
    expect(phrase).toBeInstanceOf(Float32Array);
    expect(phrase.length).toBe((2 + 6 + 5) * FRAME);
  });

  it("drops a short blip and still works afterwards", () => {
    const feed = makeSegmenter();
    feedAll(feed, [loud(), loud()]);
    const afterBlip = feedAll(feed, Array.from({ length: 5 }, quiet));
    expect(afterBlip.at(-1)).toBeNull();

    feedAll(feed, Array.from({ length: 5 }, loud));
    const real = feedAll(feed, Array.from({ length: 5 }, quiet));
    expect(real.at(-1)).toBeInstanceOf(Float32Array);
  });

  it("cuts very long speech into pieces", () => {
    const feed = makeSegmenter();
    const results = feedAll(feed, Array.from({ length: 100 }, loud));
    const pieces = results.filter(Boolean);
    expect(pieces).toHaveLength(1);
    expect(pieces[0].length).toBe(90 * FRAME);
  });
});
