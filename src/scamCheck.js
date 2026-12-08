const MEDIUM_AT = 4;
const HIGH_AT = 7;

const CUES = [
  {
    name: "asks for gift cards",
    weight: 3,
    words: ["gift card", "gift cards", "itunes card", "google play card", "steam card"],
  },
  {
    name: "asks for a wire transfer or crypto",
    weight: 3,
    words: ["wire transfer", "wire the money", "western union", "bitcoin", "crypto", "zelle", "cash app"],
  },
  {
    name: "asks you to keep it secret",
    weight: 2,
    words: [
      "don't tell anyone",
      "do not tell anyone",
      "keep this between us",
      "don't tell your",
      "do not tell your",
      "keep it a secret",
    ],
  },
  {
    name: "pushes you to act right now",
    weight: 2,
    words: ["right now", "immediately", "within the hour", "before it's too late", "last chance", "act now", "urgent"],
  },
  {
    name: "threatens arrest or legal trouble",
    weight: 3,
    words: ["arrest", "arrested", "warrant", "lawsuit", "jail", "legal action"],
  },
  {
    name: "claims to be a government agency",
    weight: 2,
    words: ["irs", "internal revenue", "social security administration", "medicare"],
  },
  {
    name: "asks for private account details",
    weight: 3,
    words: [
      "social security number",
      "ssn",
      "password",
      "pin number",
      "routing number",
      "account number",
      "verification code",
      "one-time code",
      "card number",
    ],
  },
  {
    name: "wants access to your computer",
    weight: 3,
    words: ["anydesk", "teamviewer", "remote access", "log into your computer"],
  },
  {
    name: "says something is wrong with your account",
    weight: 1,
    words: ["virus", "hacked", "suspicious activity", "fraud department", "compromised"],
  },
  {
    name: "promises a prize or refund",
    weight: 2,
    words: ["you've won", "you have won", "lottery", "sweepstakes", "prize", "refund"],
  },
];

function cleanUp(text) {
  return text.toLowerCase().replace(/[\u2018\u2019]/g, "'");
}

function escapeForRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const matchers = CUES.map((cue) => ({
  name: cue.name,
  weight: cue.weight,
  pattern: new RegExp(`\\b(?:${cue.words.map(escapeForRegex).join("|")})\\b`),
}));

export function checkLines(lines) {
  const text = cleanUp(lines.join(" "));
  const hits = matchers.filter((cue) => cue.pattern.test(text));
  const score = hits.reduce((sum, cue) => sum + cue.weight, 0);

  let level = "low";
  if (score >= HIGH_AT) level = "high";
  else if (score >= MEDIUM_AT) level = "medium";

  const reasons = hits
    .sort((a, b) => b.weight - a.weight)
    .map((cue) => cue.name);

  return { level, score, reasons };
}
