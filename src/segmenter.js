export const SAMPLE_RATE = 16000;

export function loudness(frame) {
  let total = 0;
  for (let i = 0; i < frame.length; i++) total += frame[i] * frame[i];
  return Math.sqrt(total / frame.length);
}

function stitch(frames) {
  const total = frames.reduce((sum, f) => sum + f.length, 0);
  const joined = new Float32Array(total);
  let at = 0;
  for (const f of frames) {
    joined.set(f, at);
    at += f.length;
  }
  return joined;
}

export function makeSegmenter({
  quietLevel = 0.012,
  pauseFrames = 5,
  longestFrames = 90,
  shortestFrames = 4,
  lead = 2,
} = {}) {
  let recent = [];
  let current = [];
  let loudFrames = 0;
  let quietRun = 0;

  const finish = () => {
    const audio = loudFrames >= shortestFrames ? stitch(current) : null;
    current = [];
    loudFrames = 0;
    quietRun = 0;
    return audio;
  };

  return (frame) => {
    const loud = loudness(frame) >= quietLevel;

    if (current.length === 0) {
      if (!loud) {
        recent.push(frame);
        if (recent.length > lead) recent.shift();
        return null;
      }
      current = [...recent];
      recent = [];
    }

    current.push(frame);
    if (loud) {
      loudFrames += 1;
      quietRun = 0;
    } else {
      quietRun += 1;
    }

    if (quietRun >= pauseFrames || current.length >= longestFrames) {
      return finish();
    }
    return null;
  };
}
