import { useCallback, useEffect, useRef, useState } from "react";
import Desk from "./Desk.jsx";
import FamilyShare from "./FamilyShare.jsx";
import { SAMPLE_CALLS } from "./samples.js";
import { checkLines } from "./scamCheck.js";
import { SAMPLE_RATE } from "./segmenter.js";

const PROCESSOR_FILE = new URL("./processor.js", import.meta.url);
const PROCESSOR_ID = "frame-collector";
const KEEP_LAST = 40;
const SHOW_LAST = 5;
const SAMPLE_GAP_MS = 1800;
const MODEL_DTYPE =
  new URLSearchParams(window.location.search).get("dtype") === "fp32"
    ? "fp32"
    : "q8";

const PHASE_LABELS = {
  loading: "Loading models…",
  ready: "Ready",
  asking: "Requesting permission…",
  listening: "Listening",
  failed: "Error. Reload the page to try again.",
};

const MIC_PROBLEMS = {
  NotAllowedError:
    "Microphone access is blocked. Allow it in the site settings and try again.",
  NotFoundError: "No microphone was found. Plug one in and try again.",
};

const LEVEL_TITLES = {
  medium: "Be careful with this call",
  high: "This call looks like a scam",
};

const pillLook =
  "cursor-pointer rounded-full px-6 py-3 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed";
const primaryLook = `${pillLook} bg-accent text-white enabled:hover:bg-accent-dark focus-visible:outline-accent disabled:bg-line disabled:text-muted`;
const outlineLook = `${pillLook} border border-ink text-ink enabled:hover:bg-panel focus-visible:outline-ink disabled:border-line disabled:text-muted`;
const linkLook =
  "cursor-pointer text-accent enabled:hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:text-muted";
const labelLook = "text-xs font-semibold uppercase tracking-[0.18em] text-muted";

const addLine = (list, text) => [...list, text].slice(-KEEP_LAST);

function App() {
  const [phase, setPhase] = useState("loading");
  const [problem, setProblem] = useState("");
  const [lines, setLines] = useState([]);
  const [speed, setSpeed] = useState("");
  const [sampleRunning, setSampleRunning] = useState(false);

  const speechWorker = useRef(null);
  const micRig = useRef(null);
  const tryCount = useRef(0);
  const sampleTimer = useRef(null);

  const stopSample = useCallback(() => {
    clearInterval(sampleTimer.current);
    sampleTimer.current = null;
    setSampleRunning(false);
  }, []);

  const releaseMic = useCallback(() => {
    tryCount.current += 1;
    const rig = micRig.current;
    micRig.current = null;
    if (!rig) return;
    rig.worklet.port.onmessage = null;
    rig.stream.getTracks().forEach((track) => track.stop());
    rig.source.disconnect();
    rig.worklet.disconnect();
    rig.context.close();
  }, []);

  const shutDownWorker = useCallback(() => {
    const stale = speechWorker.current;
    if (!stale) return;
    stale.onmessage = null;
    stale.onerror = null;
    stale.terminate();
    speechWorker.current = null;
  }, []);

  const spinUpWorker = useCallback(() => {
    const fresh = new Worker(new URL("./worker.js", import.meta.url), {
      type: "module",
    });

    fresh.onmessage = ({ data }) => {
      if (data.error) {
        releaseMic();
        setProblem(data.error.message ?? String(data.error));
        setPhase("failed");
      } else if (data.type === "output") {
        setLines((before) => addLine(before, data.text));
        setSpeed(
          `Last phrase: ${data.seconds.toFixed(1)} s of audio, transcribed in ${(data.took / 1000).toFixed(1)} s`,
        );
      } else if (data.type === "status" && data.status === "ready") {
        setPhase((current) => (current === "loading" ? "ready" : current));
      }
    };

    fresh.onerror = (e) => {
      releaseMic();
      setProblem(e.message || "The speech worker crashed.");
      setPhase("failed");
    };

    fresh.postMessage({ type: "init", dtype: MODEL_DTYPE });
    speechWorker.current = fresh;
    setPhase("loading");
  }, [releaseMic]);

  const startListening = async () => {
    const myTry = ++tryCount.current;
    const gotCancelled = () => myTry !== tryCount.current;
    let stream;
    let context;
    const giveBack = () => {
      stream?.getTracks().forEach((track) => track.stop());
      context?.close();
    };

    stopSample();
    setLines([]);
    setSpeed("");
    setProblem("");
    setPhase("asking");

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (gotCancelled()) return giveBack();

      context = new AudioContext({ sampleRate: SAMPLE_RATE });
      await context.audioWorklet.addModule(PROCESSOR_FILE);
      if (context.state === "suspended") await context.resume();
      if (gotCancelled()) return giveBack();

      const source = context.createMediaStreamSource(stream);
      const worklet = new AudioWorkletNode(context, PROCESSOR_ID, {
        numberOfOutputs: 0,
      });
      worklet.port.onmessage = ({ data }) => {
        speechWorker.current?.postMessage({ type: "audio", frame: data.frame }, [
          data.frame.buffer,
        ]);
      };
      source.connect(worklet);

      micRig.current = { stream, context, source, worklet };
      setPhase("listening");
    } catch (err) {
      giveBack();
      if (gotCancelled()) return;
      setProblem(MIC_PROBLEMS[err.name] ?? err.message);
      setPhase("ready");
    }
  };

  const stopListening = () => {
    releaseMic();
    speechWorker.current?.postMessage({ type: "reset" });
    setLines([]);
    setSpeed("");
    setProblem("");
    setPhase("ready");
  };

  const playSample = (sample) => {
    stopSample();
    setLines([]);
    setSpeed("");
    setSampleRunning(true);

    let next = 0;
    const showNext = () => {
      if (next >= sample.lines.length) {
        stopSample();
        return;
      }
      const line = sample.lines[next];
      next += 1;
      setLines((before) => addLine(before, line));
    };

    showNext();
    sampleTimer.current = setInterval(showNext, SAMPLE_GAP_MS);
  };

  useEffect(() => {
    spinUpWorker();
    return () => {
      stopSample();
      releaseMic();
      shutDownWorker();
    };
  }, [spinUpWorker, stopSample, releaseMic, shutDownWorker]);

  const micIsOn = phase === "asking" || phase === "listening";
  const verdict = checkLines(lines);
  let deskMode = "idle";
  if (verdict.level !== "low") deskMode = "warning";
  else if (phase === "listening" || sampleRunning) deskMode = "listening";

  return (
    <main className="mx-auto max-w-2xl px-5 pt-12 pb-16 sm:pt-20">
      <p className={labelLook}>Scam call checker</p>
      <h1 className="mt-3 text-5xl font-semibold tracking-tight sm:text-7xl">
        Tripwire
      </h1>
      <p className="mt-4 max-w-md text-xl text-muted sm:text-2xl">
        Listens to the call on this computer and tells you when it sounds like a
        scam. Nothing leaves this tab.
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={startListening}
          disabled={phase !== "ready"}
          className={primaryLook}
        >
          Start microphone
        </button>
        <button
          type="button"
          onClick={stopListening}
          disabled={!micIsOn}
          className={outlineLook}
        >
          Stop
        </button>
      </div>

      <div className="mt-10 rounded-[28px] bg-panel px-6 pt-8 pb-5">
        <Desk mode={deskMode} />
        <p role="status" className="mt-3 text-center text-sm text-muted">
          {PHASE_LABELS[phase]}
        </p>
      </div>

      {problem && (
        <p role="alert" className="mt-4 text-danger-ink">
          Error: {problem}
        </p>
      )}

      {verdict.level !== "low" && (
        <section
          role="alert"
          className="mt-6 rounded-[20px] bg-danger-soft p-6 text-danger-ink"
        >
          <h2 className="text-2xl font-semibold tracking-tight">
            {LEVEL_TITLES[verdict.level]}
          </h2>
          <p className="mt-2">
            Don't send money or share codes. Hang up and call the real number
            yourself.
          </p>
          <ul className="mt-4 divide-y divide-danger-line border-y border-danger-line text-sm">
            {verdict.reasons.map((reason) => (
              <li key={reason} className="py-2">
                {reason}
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className={`${labelLook} mt-10`}>Heard</p>
      <ul
        aria-label="Transcript preview"
        className="mt-3 min-h-12 divide-y divide-line border-y border-line"
      >
        {lines.slice(-SHOW_LAST).map((line, i) => (
          <li key={i} className="py-2">
            {line}
          </li>
        ))}
      </ul>
      {speed && <p className="mt-2 text-sm text-muted">{speed}</p>}

      <p className={`${labelLook} mt-10`}>Try it without a microphone</p>
      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
        {SAMPLE_CALLS.map((sample) => (
          <button
            key={sample.id}
            type="button"
            onClick={() => playSample(sample)}
            disabled={micIsOn || sampleRunning}
            className={linkLook}
          >
            {sample.label}
          </button>
        ))}
      </div>

      <FamilyShare verdict={verdict} />

      <p className="mt-10 text-sm text-muted">
        Model: whisper-tiny.en ({MODEL_DTYPE}), running in this tab.
      </p>
    </main>
  );
}

export default App;
