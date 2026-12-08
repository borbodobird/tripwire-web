import { ml_kem768 } from "@noble/post-quantum/ml-kem.js";

const toText = (bytes) => btoa(String.fromCharCode(...bytes));
const fromText = (text) => Uint8Array.from(atob(text), (ch) => ch.charCodeAt(0));

function aesKey(secret, job) {
  return crypto.subtle.importKey("raw", secret, "AES-GCM", false, [job]);
}

export function makeFamilyKeys() {
  const { publicKey, secretKey } = ml_kem768.keygen();
  return { publicKey: toText(publicKey), secretKey: toText(secretKey) };
}

export async function lockCard(publicKeyText, card) {
  const { cipherText, sharedSecret } = ml_kem768.encapsulate(fromText(publicKeyText));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await aesKey(sharedSecret, "encrypt");
  const scrambled = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(JSON.stringify(card)),
  );
  return JSON.stringify({
    ct: toText(cipherText),
    iv: toText(iv),
    body: toText(new Uint8Array(scrambled)),
  });
}

export async function unlockCard(secretKeyText, lockedText) {
  const { ct, iv, body } = JSON.parse(lockedText);
  const sharedSecret = ml_kem768.decapsulate(fromText(ct), fromText(secretKeyText));
  const key = await aesKey(sharedSecret, "decrypt");
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromText(iv) },
    key,
    fromText(body),
  );
  return JSON.parse(new TextDecoder().decode(plain));
}
