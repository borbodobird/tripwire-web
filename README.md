# Tripwire

A web page that listens to a phone call on your own computer and warns you when the call sounds like a scam. The speech model runs inside the browser tab, so the audio never gets uploaded anywhere.

Live site: `https://YOUR-USERNAME.github.io/tripwire-web/` (fill this in after you deploy)

## About this project

I made Tripwire for the PennApps Edge AI track to find out whether a scam-call warning could run entirely in the browser, so a private phone call never has to be sent to anyone's server. [Add your own reason here, for example someone you know who got a call like this.] For the look, I kept the page to one calm column: a small label, a big title, one sentence of explanation and two buttons, with lots of empty space. I followed the way Apple's home page gives each section a short headline, one supporting sentence and a couple of plain actions. The small desk drawing shows sound waves while it is listening and a buzzing red phone when it hears a scam, and red is used only for warnings.

## What it does

- Listens through the microphone. Put the phone on speaker next to the computer.
- Turns speech into text with a small Whisper model (`whisper-tiny.en`) using Transformers.js.
- Checks the text for scam patterns like gift card requests, arrest threats, "don't tell anyone", rushing you, and asking for a social security number or password.
- Shows a warning with the reasons in plain words.
- Has two sample calls (one scam, one normal) so you can try it without a microphone.
- Has an optional demo that locks an alert for a family member with ML-KEM-768, a post-quantum key exchange.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:5173/tripwire-web/ (the path matters because of the `base` setting in `vite.config.js`). The first load downloads the speech model, so wait for the status line to say "Ready". After that it keeps working if you turn off the wifi, because the model is cached and everything runs in the tab.

Other commands:

```
npm run build     makes the dist folder
npm run preview   serves the built site
npm test          runs the unit tests
```

## Put it on GitHub Pages

1. Make a public repo named `tripwire-web` and push this folder to the `main` branch.
2. In the repo go to Settings, then Pages, and set Source to "GitHub Actions".
3. The workflow in `.github/workflows/deploy.yml` builds the site and publishes it. Watch it in the Actions tab.

If you name the repo something else, change `base` in `vite.config.js` to match.

## How it works

1. `src/processor.js` is an audio worklet. It collects the microphone audio (16 kHz) into small frames.
2. `src/worker.js` runs in a web worker so the page stays smooth. It uses `src/segmenter.js` to cut the audio into phrases by watching for pauses, then transcribes each phrase.
3. `src/App.jsx` collects the text lines and passes them to `checkLines` in `src/scamCheck.js`.
4. `checkLines` looks for phrases in ten groups (for example "asks for gift cards"). Each group has a weight. The weights add up to a score: 4 or more shows "Be careful", 7 or more shows "This call looks like a scam".
5. `src/Desk.jsx` is the small drawing that changes while it listens and when it warns.
6. `src/FamilyShare.jsx` and `src/secureCard.js` are the optional family demo.

## Speed numbers

The page shows how long the last phrase took to transcribe. Add `?dtype=fp32` to the address to use the full precision model instead of the default 8-bit one (`q8`) and compare. Fill in your own results:

| Model precision | Computer / browser | Audio length | Time to transcribe | Notes |
| --- | --- | --- | --- | --- |
| q8 (default) | | | | |
| fp32 | | | | |

## What it can't do

- English only, and speakerphone audio is noisy, so the text will have mistakes.
- The scam check is a keyword list, not real understanding. It can miss new wording, and it can raise a false alarm (for example a real bank saying it will never ask for your password).
- A browser can't listen to a normal phone call directly, which is why the phone has to be on speaker.
- The family demo keeps both sides on one page and is only a demo. A real version would need proper key storage and a way to send the alert.
- It is a helper, not a guarantee. If a call feels wrong, hang up and call the real number yourself.

## How I built it

Write this part yourself, in your own words: what you wrote, what tools you used (including any AI tools), what was hard, and what you learned.

## Credits

- [Transformers.js](https://github.com/huggingface/transformers.js) by Hugging Face
- Whisper by OpenAI, using the `Xenova/whisper-tiny.en` ONNX conversion (see the model card for its license)
- [noble-post-quantum](https://github.com/paulmillr/noble-post-quantum) by Paul Miller
- React, Vite, and Tailwind CSS

## License

MIT, see `LICENSE`.
