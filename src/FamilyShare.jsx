import { useState } from "react";
import { lockCard, makeFamilyKeys, unlockCard } from "./secureCard.js";

const smallButton =
  "cursor-pointer rounded-full bg-ink px-4 py-2 text-sm font-medium text-white enabled:hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:bg-line disabled:text-muted";
const boxLook =
  "w-full rounded-xl border border-line bg-white p-3 font-mono text-xs text-ink";

function FamilyShare({ verdict }) {
  const [keys, setKeys] = useState(null);
  const [friendKey, setFriendKey] = useState("");
  const [locked, setLocked] = useState("");
  const [toOpen, setToOpen] = useState("");
  const [opened, setOpened] = useState("");
  const [trouble, setTrouble] = useState("");

  const makeKeys = () => {
    setKeys(makeFamilyKeys());
    setTrouble("");
  };

  const lockAlert = async () => {
    setTrouble("");
    try {
      const card = {
        time: new Date().toISOString(),
        level: verdict.level,
        reasons: verdict.reasons,
      };
      setLocked(await lockCard(friendKey.trim(), card));
    } catch {
      setLocked("");
      setTrouble("That public key didn't work. Copy the whole key from step 1.");
    }
  };

  const unlockAlert = async () => {
    setTrouble("");
    if (!keys) {
      setTrouble("Make the family keys first (step 1).");
      return;
    }
    try {
      const card = await unlockCard(keys.secretKey, toOpen.trim());
      setOpened(JSON.stringify(card, null, 2));
    } catch {
      setOpened("");
      setTrouble(
        "Couldn't unlock that. Paste the whole locked alert, and make sure it was locked with the key from step 1.",
      );
    }
  };

  return (
    <details className="mt-10 border-t border-line pt-4">
      <summary className="cursor-pointer text-lg font-medium">
        Optional: send an alert to a family member
      </summary>

      <div className="mt-3 space-y-4 text-sm">
        <p>
          A small demo of a post-quantum lock (ML-KEM-768). Both sides are on
          this page so you can try it by yourself.
        </p>

        <div className="space-y-2">
          <p className="font-medium">1. The family member makes keys</p>
          <button type="button" onClick={makeKeys} className={smallButton}>
            Make family keys
          </button>
          {keys && (
            <textarea
              readOnly
              aria-label="Family public key"
              value={keys.publicKey}
              rows={3}
              className={boxLook}
            />
          )}
        </div>

        <div className="space-y-2">
          <p className="font-medium">2. Lock the current alert</p>
          <textarea
            aria-label="Paste the family public key"
            value={friendKey}
            onChange={(e) => setFriendKey(e.target.value)}
            rows={3}
            className={boxLook}
          />
          <button
            type="button"
            onClick={lockAlert}
            disabled={!friendKey.trim()}
            className={smallButton}
          >
            Lock alert
          </button>
          {locked && (
            <textarea
              readOnly
              aria-label="Locked alert"
              value={locked}
              rows={4}
              className={boxLook}
            />
          )}
        </div>

        <div className="space-y-2">
          <p className="font-medium">3. The family member unlocks it</p>
          <textarea
            aria-label="Paste a locked alert"
            value={toOpen}
            onChange={(e) => setToOpen(e.target.value)}
            rows={4}
            className={boxLook}
          />
          <button
            type="button"
            onClick={unlockAlert}
            disabled={!toOpen.trim()}
            className={smallButton}
          >
            Unlock alert
          </button>
          {opened && <pre className={boxLook}>{opened}</pre>}
        </div>

        {trouble && <p role="alert">{trouble}</p>}
      </div>
    </details>
  );
}

export default FamilyShare;
