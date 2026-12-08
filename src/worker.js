import { pipeline } from "@huggingface/transformers";
import { makeSegmenter, SAMPLE_RATE } from "./segmenter.js";

const MODEL = "Xenova/whisper-tiny.en";

let transcriber = null;
let segmenter = makeSegmenter();
let queue = [];
let working = false;
let runNumber = 0;

async function workThroughQueue() {
  if (working) return;
  working = true;

  while (queue.length > 0) {
    const myRun = runNumber;
    const audio = queue.shift();
    const began = performance.now();

    try {
      const result = await transcriber(audio);
      const text = result.text.trim();
      if (text && myRun === runNumber) {
        self.postMessage({
          type: "output",
          text,
          seconds: audio.length / SAMPLE_RATE,
          took: performance.now() - began,
        });
      }
    } catch (err) {
      self.postMessage({ error: err });
    }
  }

  working = false;
}

self.onmessage = async ({ data }) => {
  if (data.type === "init") {
    try {
      transcriber = await pipeline("automatic-speech-recognition", MODEL, {
        dtype: data.dtype,
      });
      self.postMessage({ type: "status", status: "ready" });
    } catch (err) {
      self.postMessage({ error: err });
    }
  } else if (data.type === "audio" && transcriber) {
    const utterance = segmenter(data.frame);
    if (utterance) {
      queue.push(utterance);
      workThroughQueue();
    }
  } else if (data.type === "reset") {
    runNumber += 1;
    queue = [];
    segmenter = makeSegmenter();
  }
};
