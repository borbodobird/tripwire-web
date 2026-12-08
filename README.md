# Tripwire

A web page that listens to a phone call on your own computer and warns you when the call sounds like a scam. The speech model runs inside the browser tab, so the audio never gets uploaded anywhere.

Live site: [https://borbodobird.github.io/tripwire-web/](https://borbodobird.github.io/tripwire-web/)

## About this project

I made Tripwire to find out whether a scam-call warning could run entirely in the browser, so a private phone call never has to be sent to anyone's server. The reason I spent my time to build this project is to be able to protect adults, specifically elder adults such as my grandma, from being victim to scam calls and fraud. People like my grandma, who aren't good at technology or speaking English, are very prone to one miss click from losing their life savings, so I wanted to do my part and help out the elders who have to deal with scam calls. Likewise, I was appalled to learn that the financial loss for such crimes was over $7.7B in 2025. Typically, criminals contact their elderly victims online, extract sensitive information, and then drain their life savings. (https://www.fbi.gov/news/press-releases/cryptocurrency-and-ai-scams-bilk-americans-of-billions). To battle these problems at once, I created TripWire. On the website, the small desk drawing shows sound waves while it is listening and a buzzing red phone when it hears a scam, and red is used only for warnings.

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

Then open http://localhost:5173/tripwire-web/. The first load downloads the speech model, so wait for the status line to say "Ready". After that it keeps working if you turn off the wifi, because the model is cached and everything runs in the tab.

Other commands:

```
npm run build     makes the dist folder
npm run preview   serves the built site
npm test          runs the unit tests
```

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

I built this project by designing the 10-category weighted scam classifier (`scamCheck.js`), the pause-based audio segmenter (`segmenter.js`), and the animated desk UI (`Desk.jsx`) using React, Vite, and Tailwind CSS. For the speech recognition and cryptography part of the website, I integrated Hugging Face's Transformers.js (`Xenova/whisper-tiny.en`) and `@noble/post-quantum` (`ML-KEM-768` + `AES-GCM`), using AI tools to help scaffold boilerplate code and debug Web Worker setups. The hardest part was keeping the browser tab responsive while capturing 16 kHz microphone audio and running Whisper inference simultaneously, which I solved by isolating audio capture in an `AudioWorklet` (`processor.js`) and moving transcription off the main thread into `worker.js`. Through building this, I learned how 8-bit ONNX quantization (`q8` vs. `fp32`) and compact rule-based classifiers make real-time, private edge AI practical inside a standard web browser.

## Credits

- [Transformers.js](https://github.com/huggingface/transformers.js) by Hugging Face
- Whisper by OpenAI, using the `Xenova/whisper-tiny.en` ONNX conversion (see the model card for its license)
- [noble-post-quantum](https://github.com/paulmillr/noble-post-quantum) by Paul Miller
- React, Vite, and Tailwind CSS

## License

MIT, see `LICENSE`.
